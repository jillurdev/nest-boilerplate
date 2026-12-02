import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	Injectable,
	UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { User } from "@prisma/client";
import { randomUUID } from "crypto";
import { Request, Response } from "express";

import { COOKIE_NAMES } from "@/common/constants";
import { OtpType, UserStatus } from "@/common/enums";
import { respond } from "@/common/helpers";
import { JwtPayload } from "@/common/interfaces/jwt-payload.interface";
import { AppMessages } from "@/common/messages/app.messages";
import { clearAuthCookies, setAuthCookies } from "@/common/utils/cookie.util";
import { getDeviceName, getPlatform } from "@/common/utils/device.util";
import {
	comparePassword,
	hashPassword,
	safeEqual,
	sha256,
} from "@/common/utils/hash.util";
import { getClientIp, getUserAgent } from "@/common/utils/request.util";
import { configs } from "@/config";
import { PrismaService } from "@/database/prisma/prisma.service";
import { MailService } from "@/shared/mail/mail.service";
import { toPublicUser } from "@/modules/users/users.select";

import { EmailDto } from "./dto/email.dto";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import { VerifyEmailDto } from "./dto/verify-email.dto";
import { OtpService } from "./otp.service";

@Injectable()
export class AuthService {
	/** Lazily created so unknown-email logins cost the same as real ones (anti-enumeration). */
	private dummyHash?: string;

	constructor(
		private readonly prisma: PrismaService,
		private readonly jwt: JwtService,
		private readonly otp: OtpService,
		private readonly mail: MailService,
	) {}

	// ═══════════════════════════════════════════════════════════════
	// Registration & email verification
	// ═══════════════════════════════════════════════════════════════

	async register(dto: RegisterDto) {
		if (await this.prisma.userExistsByEmail(dto.email)) {
			throw new ConflictException(AppMessages.user.emailExists);
		}

		if (dto.phone && (await this.prisma.userExistsByPhone(dto.phone))) {
			throw new ConflictException(AppMessages.user.phoneExists);
		}

		const needsVerification = configs.auth.requireEmailVerification;

		const user = await this.prisma.user.create({
			data: {
				email: dto.email,
				phone: dto.phone,
				fullName: dto.fullName,
				passwordHash: await hashPassword(dto.password),
				status: needsVerification
					? UserStatus.PENDING_VERIFICATION
					: UserStatus.ACTIVE,
				isVerified: !needsVerification,
				emailVerifiedAt: needsVerification ? null : new Date(),
			},
		});

		if (needsVerification) {
			await this.sendOtp(user, OtpType.EMAIL_VERIFICATION);

			return respond(
				{ email: user.email },
				AppMessages.auth.registerVerifyEmail,
			);
		}

		return respond(toPublicUser(user), AppMessages.auth.registerSuccess);
	}

	async verifyEmail(dto: VerifyEmailDto) {
		const user = await this.prisma.findUserByEmail(dto.email);

		// Same error for "no such user" and "wrong code" — don't leak which emails exist
		if (!user) {
			throw new BadRequestException(AppMessages.auth.otpInvalid);
		}

		if (user.isVerified) {
			throw new BadRequestException(AppMessages.auth.alreadyVerified);
		}

		await this.otp.verify(user.id, OtpType.EMAIL_VERIFICATION, dto.otp);

		await this.prisma.user.update({
			where: { id: user.id },
			data: {
				isVerified: true,
				emailVerifiedAt: new Date(),
				...(user.status === UserStatus.PENDING_VERIFICATION && {
					status: UserStatus.ACTIVE,
				}),
			},
		});

		return respond(null, AppMessages.auth.emailVerified);
	}

	async resendVerificationOtp(dto: EmailDto) {
		const user = await this.prisma.findUserByEmail(dto.email);

		if (user && !user.isVerified) {
			await this.sendOtp(user, OtpType.EMAIL_VERIFICATION);
		}

		return respond(null, AppMessages.auth.otpSent);
	}

	// ═══════════════════════════════════════════════════════════════
	// Login / refresh / logout
	// ═══════════════════════════════════════════════════════════════

	async login(dto: LoginDto, req: Request, res: Response) {
		const user = await this.prisma.findUserByEmail(dto.email);

		const passwordMatches = user
			? await comparePassword(dto.password, user.passwordHash)
			: await comparePassword(dto.password, await this.getDummyHash());

		if (!user || !passwordMatches) {
			throw new UnauthorizedException(AppMessages.auth.invalidCredentials);
		}

		this.assertCanLogin(user);

		const tokens = await this.createSession(user, req, dto.deviceId);

		setAuthCookies(res, tokens);

		return respond(
			{ user: toPublicUser(user), ...tokens },
			AppMessages.auth.loginSuccess,
		);
	}

	/** Rotates the refresh token: the old one stops working immediately. */
	async refresh(req: Request, res: Response, bodyToken?: string) {
		const token = req.cookies?.[COOKIE_NAMES.REFRESH_TOKEN] ?? bodyToken;

		if (!token) {
			throw new UnauthorizedException(AppMessages.auth.invalidToken);
		}

		const payload = await this.verifyRefreshToken(token);

		const session = await this.prisma.session.findUnique({
			where: { refreshTokenId: payload.sid },
			include: { user: true },
		});

		if (
			!session ||
			session.revokedAt ||
			session.expiresAt <= new Date() ||
			!safeEqual(sha256(token), session.refreshTokenHash)
		) {
			clearAuthCookies(res);
			throw new UnauthorizedException(AppMessages.auth.invalidToken);
		}

		try {
			this.assertCanLogin(session.user);
		} catch (error) {
			clearAuthCookies(res);
			throw error;
		}

		const newSid = randomUUID();
		const tokens = await this.signTokens(session.userId, newSid);

		await this.prisma.session.update({
			where: { id: session.id },
			data: {
				refreshTokenId: newSid,
				refreshTokenHash: sha256(tokens.refreshToken),
				lastUsedAt: new Date(),
				expiresAt: this.refreshExpiry(),
			},
		});

		setAuthCookies(res, tokens);

		return respond(tokens, AppMessages.auth.tokenRefreshed);
	}

	/** Revokes the current device's session. Needs only the refresh token. */
	async logout(req: Request, res: Response, bodyToken?: string) {
		const token = req.cookies?.[COOKIE_NAMES.REFRESH_TOKEN] ?? bodyToken;

		if (token) {
			try {
				const payload = await this.verifyRefreshToken(token);

				await this.prisma.session.updateMany({
					where: { refreshTokenId: payload.sid, revokedAt: null },
					data: { revokedAt: new Date() },
				});
			} catch {
				// Invalid / expired token: nothing to revoke, still clear cookies
			}
		}

		clearAuthCookies(res);

		return respond(null, AppMessages.auth.logoutSuccess);
	}

	async logoutAll(userId: string, res: Response) {
		await this.prisma.session.updateMany({
			where: { userId, revokedAt: null },
			data: { revokedAt: new Date() },
		});

		clearAuthCookies(res);

		return respond(null, AppMessages.auth.logoutAllSuccess);
	}

	// ═══════════════════════════════════════════════════════════════
	// Password reset
	// ═══════════════════════════════════════════════════════════════

	async forgotPassword(dto: EmailDto) {
		const user = await this.prisma.findUserByEmail(dto.email);

		if (user && user.status !== UserStatus.BANNED) {
			await this.sendOtp(user, OtpType.PASSWORD_RESET);
		}

		// Always the same answer: never reveal whether the email is registered
		return respond(null, AppMessages.auth.passwordResetRequested);
	}

	async resetPassword(dto: ResetPasswordDto) {
		const user = await this.prisma.findUserByEmail(dto.email);

		if (!user) {
			throw new BadRequestException(AppMessages.auth.otpInvalid);
		}

		await this.otp.verify(user.id, OtpType.PASSWORD_RESET, dto.otp);

		const passwordHash = await hashPassword(dto.newPassword);

		await this.prisma.$transaction([
			this.prisma.user.update({
				where: { id: user.id },
				data: { passwordHash },
			}),
			// A reset must log the account out everywhere
			this.prisma.session.updateMany({
				where: { userId: user.id, revokedAt: null },
				data: { revokedAt: new Date() },
			}),
		]);

		return respond(null, AppMessages.auth.passwordResetSuccess);
	}

	// ═══════════════════════════════════════════════════════════════
	// Internals
	// ═══════════════════════════════════════════════════════════════

	private async getDummyHash() {
		this.dummyHash ??= await hashPassword(randomUUID());
		return this.dummyHash;
	}

	private assertCanLogin(user: Pick<User, "status" | "statusReason">) {
		switch (user.status) {
			case UserStatus.ACTIVE:
				return;
			case UserStatus.PENDING_VERIFICATION:
				throw new ForbiddenException(
					AppMessages.auth.accountPendingVerification,
				);
			case UserStatus.SUSPENDED:
				throw new ForbiddenException(
					AppMessages.auth.accountSuspended(user.statusReason),
				);
			case UserStatus.BANNED:
				throw new ForbiddenException(
					AppMessages.auth.accountBanned(user.statusReason),
				);
			default:
				throw new ForbiddenException(AppMessages.auth.accountDeactivated);
		}
	}

	private async sendOtp(user: User, type: OtpType) {
		const code = await this.otp.issue(user.id, type);

		if (type === OtpType.EMAIL_VERIFICATION) {
			await this.mail.sendVerificationEmail(user.email, user.fullName, code);
		} else {
			await this.mail.sendPasswordResetEmail(user.email, user.fullName, code);
		}
	}

	private refreshExpiry() {
		return new Date(Date.now() + configs.jwt.refreshExpiresInSec * 1000);
	}

	private async signTokens(userId: string, sid: string) {
		const payload: JwtPayload = { sub: userId, sid };

		const [accessToken, refreshToken] = await Promise.all([
			this.jwt.signAsync(payload, {
				secret: configs.jwt.secret,
				expiresIn: configs.jwt.accessExpiresInSec,
			}),
			this.jwt.signAsync(payload, {
				secret: configs.jwt.refreshSecret,
				expiresIn: configs.jwt.refreshExpiresInSec,
			}),
		]);

		return { accessToken, refreshToken };
	}

	private async verifyRefreshToken(token: string): Promise<JwtPayload> {
		try {
			return await this.jwt.verifyAsync<JwtPayload>(token, {
				secret: configs.jwt.refreshSecret,
			});
		} catch {
			throw new UnauthorizedException(AppMessages.auth.invalidToken);
		}
	}

	private async createSession(user: User, req: Request, deviceId?: string) {
		const sid = randomUUID();
		const tokens = await this.signTokens(user.id, sid);

		const userAgent = getUserAgent(req);
		const ipAddress = getClientIp(req);

		await this.prisma.$transaction([
			this.prisma.session.create({
				data: {
					userId: user.id,
					refreshTokenId: sid,
					// sha256, not bcrypt: bcrypt only reads the first 72 bytes, which
					// are nearly identical for every JWT.
					refreshTokenHash: sha256(tokens.refreshToken),
					deviceId,
					deviceName: getDeviceName(userAgent),
					platform: getPlatform(userAgent),
					ipAddress,
					userAgent,
					expiresAt: this.refreshExpiry(),
				},
			}),
			this.prisma.user.update({
				where: { id: user.id },
				data: { lastLoginAt: new Date(), lastIpAddress: ipAddress },
			}),
			// Housekeeping: drop expired sessions on every login
			this.prisma.session.deleteMany({
				where: { expiresAt: { lt: new Date() } },
			}),
		]);

		return tokens;
	}
}
