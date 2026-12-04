import {
	BadRequestException,
	ForbiddenException,
	Injectable,
	UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { User } from "@prisma/client";
import { randomUUID } from "crypto";
import { Request, Response } from "express";

import { AUDIT_ACTIONS, COOKIE_NAMES } from "@/common/constants";
import { NotificationType, OtpType, UserStatus } from "@/common/enums";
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
import { buildRequestInfo } from "@/common/utils/request-info.util";
import { getClientIp, getUserAgent } from "@/common/utils/request.util";
import { configs } from "@/config";
import { PrismaService } from "@/database/prisma/prisma.service";
import { toPublicUser } from "@/database/selects/user.select";
import { NotificationsService } from "@/modules/notifications/notifications.service";
import { AuditService } from "@/shared/audit/audit.service";
import { MailService } from "@/shared/mail/mail.service";

import { CheckUsernameDto } from "./dto/check-username.dto";
import { EmailDto } from "./dto/email.dto";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import { VerifyOtpDto } from "./dto/verify-otp.dto";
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
		private readonly audit: AuditService,
		private readonly notifications: NotificationsService,
	) {}

	// ═══════════════════════════════════════════════════════════════
	// 1. Registration + email verification (6-digit code)
	// ═══════════════════════════════════════════════════════════════

	async register(dto: RegisterDto, req: Request) {
		await this.prisma.assertUserFieldsAvailable({
			email: dto.email,
			phone: dto.phone,
			username: dto.username,
		});

		const needsVerification = configs.auth.requireEmailVerification;

		const user = await this.prisma.user.create({
			data: {
				email: dto.email,
				username: dto.username,
				phone: dto.phone,
				fullName: dto.fullName,
				passwordHash: await hashPassword(dto.password),
				status: needsVerification
					? UserStatus.PENDING_VERIFICATION
					: UserStatus.ACTIVE,
				isVerified: !needsVerification,
				emailVerifiedAt: needsVerification ? null : new Date(),
				profile: { create: {} },
				settings: { create: {} },
			},
		});

		await this.audit.log({
			action: AUDIT_ACTIONS.REGISTER,
			actorId: user.id,
			targetType: "User",
			targetId: user.id,
			ipAddress: getClientIp(req),
		});

		if (needsVerification) {
			await this.sendOtp(user, OtpType.EMAIL_VERIFICATION, req, true);

			return respond(
				{ email: user.email },
				AppMessages.auth.registerVerifyEmail,
			);
		}

		await this.sendWelcome(user.id);

		return respond(toPublicUser(user), AppMessages.auth.registerSuccess);
	}

	/**
	 * Confirms the email with the 6-digit code and logs the user in right away
	 * (this is the user's first login — no password prompt needed again).
	 */
	async verifyEmail(dto: VerifyOtpDto, req: Request, res: Response) {
		const user = await this.prisma.findUserByEmail(dto.email);

		// Same error for "no such user" and "wrong code" — don't leak which emails exist
		if (!user) {
			throw new BadRequestException(AppMessages.auth.otpInvalid);
		}

		if (user.isVerified) {
			throw new BadRequestException(AppMessages.auth.alreadyVerified);
		}

		await this.otp.verify(user.id, OtpType.EMAIL_VERIFICATION, dto.otp);

		const verified = await this.prisma.user.update({
			where: { id: user.id },
			data: {
				isVerified: true,
				emailVerifiedAt: new Date(),
				...(user.status === UserStatus.PENDING_VERIFICATION && {
					status: UserStatus.ACTIVE,
				}),
			},
		});

		await this.audit.log({
			action: AUDIT_ACTIONS.EMAIL_VERIFIED,
			actorId: user.id,
			targetType: "User",
			targetId: user.id,
			ipAddress: getClientIp(req),
		});
		await this.sendWelcome(user.id);

		return this.startSession(
			verified,
			req,
			res,
			AppMessages.auth.emailVerifiedLoggedIn,
			dto.deviceId,
			AUDIT_ACTIONS.LOGIN,
		);
	}

	async resendVerificationOtp(dto: EmailDto, req: Request) {
		const user = await this.prisma.findUserByEmail(dto.email);

		if (user && !user.isVerified) {
			await this.sendOtp(user, OtpType.EMAIL_VERIFICATION, req);
		}

		return respond(null, AppMessages.auth.otpSent);
	}

	/** For the sign-up form: is this username free? */
	async checkUsername(dto: CheckUsernameDto) {
		const taken = await this.prisma.user.count({
			where: { username: dto.username },
		});

		return respond(
			{ username: dto.username, available: taken === 0 },
			taken === 0
				? AppMessages.auth.usernameAvailable
				: AppMessages.auth.usernameTaken,
		);
	}

	// ═══════════════════════════════════════════════════════════════
	// 2. Login: password, or passwordless with a 6-digit code
	// ═══════════════════════════════════════════════════════════════

	async login(dto: LoginDto, req: Request, res: Response) {
		const user = await this.prisma.findUserByEmail(dto.email);

		const passwordMatches = user
			? await comparePassword(dto.password, user.passwordHash)
			: await comparePassword(dto.password, await this.getDummyHash());

		if (!user || !passwordMatches) {
			throw new UnauthorizedException(AppMessages.auth.invalidCredentials);
		}

		return this.startSession(
			user,
			req,
			res,
			AppMessages.auth.loginSuccess,
			dto.deviceId,
			AUDIT_ACTIONS.LOGIN,
		);
	}

	/** Step 1 of code login: email me a 6-digit code. Always answers the same way. */
	async requestLoginCode(dto: EmailDto, req: Request) {
		const user = await this.prisma.findUserByEmail(dto.email);

		if (user && user.status === UserStatus.ACTIVE) {
			await this.sendOtp(user, OtpType.LOGIN, req);
		}

		return respond(null, AppMessages.auth.otpSent);
	}

	/** Step 2 of code login: exchange the code for a session. */
	async verifyLoginCode(dto: VerifyOtpDto, req: Request, res: Response) {
		const user = await this.prisma.findUserByEmail(dto.email);

		// Don't consume a code for accounts that can't log in; same generic error
		if (!user || user.status !== UserStatus.ACTIVE) {
			throw new BadRequestException(AppMessages.auth.otpInvalid);
		}

		await this.otp.verify(user.id, OtpType.LOGIN, dto.otp);

		return this.startSession(
			user,
			req,
			res,
			AppMessages.auth.loginSuccess,
			dto.deviceId,
			AUDIT_ACTIONS.LOGIN_WITH_CODE,
		);
	}

	// ═══════════════════════════════════════════════════════════════
	// 3. Refresh / logout
	// ═══════════════════════════════════════════════════════════════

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

	async logoutAll(userId: string, req: Request, res: Response) {
		await this.prisma.session.updateMany({
			where: { userId, revokedAt: null },
			data: { revokedAt: new Date() },
		});

		await this.audit.log({
			action: AUDIT_ACTIONS.LOGOUT_ALL,
			actorId: userId,
			ipAddress: getClientIp(req),
		});

		clearAuthCookies(res);

		return respond(null, AppMessages.auth.logoutAllSuccess);
	}

	// ═══════════════════════════════════════════════════════════════
	// 4. Password reset (6-digit code)
	// ═══════════════════════════════════════════════════════════════

	async forgotPassword(dto: EmailDto, req: Request) {
		const user = await this.prisma.findUserByEmail(dto.email);

		if (user && user.status !== UserStatus.BANNED) {
			await this.sendOtp(user, OtpType.PASSWORD_RESET, req);
		}

		// Always the same answer: never reveal whether the email is registered
		return respond(null, AppMessages.auth.passwordResetRequested);
	}

	async resetPassword(dto: ResetPasswordDto, req: Request) {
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

		await this.audit.log({
			action: AUDIT_ACTIONS.PASSWORD_RESET,
			actorId: user.id,
			targetType: "User",
			targetId: user.id,
			ipAddress: getClientIp(req),
		});

		await this.notifications.notify(user.id, {
			type: NotificationType.SECURITY,
			title: AppMessages.notification.passwordChangedTitle,
			body: AppMessages.notification.passwordChangedBody,
		});
		void this.mail.sendPasswordChangedEmail(
			user.email,
			user.fullName,
			buildRequestInfo(req),
		);

		return respond(null, AppMessages.auth.passwordResetSuccess);
	}

	// ═══════════════════════════════════════════════════════════════
	// Internals
	// ═══════════════════════════════════════════════════════════════

	/** Checks the account, creates a session, sets cookies and builds the login response. */
	private async startSession(
		user: User,
		req: Request,
		res: Response,
		message: string,
		deviceId: string | undefined,
		auditAction:
			| typeof AUDIT_ACTIONS.LOGIN
			| typeof AUDIT_ACTIONS.LOGIN_WITH_CODE,
	) {
		this.assertCanLogin(user);

		const ipAddress = getClientIp(req);
		const tokens = await this.createSession(user, req, deviceId);

		setAuthCookies(res, tokens);

		await this.audit.log({
			action: auditAction,
			actorId: user.id,
			targetType: "User",
			targetId: user.id,
			ipAddress,
		});

		return respond({ user: toPublicUser(user), ...tokens }, message);
	}

	private sendWelcome(userId: string) {
		return this.notifications.notify(userId, {
			type: NotificationType.ACCOUNT,
			title: AppMessages.notification.welcomeTitle,
			body: AppMessages.notification.welcomeBody,
		});
	}

	private async getDummyHash(): Promise<string> {
		const hash: string = this.dummyHash ?? (await hashPassword(randomUUID()));
		this.dummyHash = hash;

		return hash;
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

	/**
	 * Issues a code and emails it, unless one was sent moments ago (cooldown).
	 * `critical`: wait for delivery and fail the request if the email can't be sent.
	 * Anonymous endpoints (resend / login code / forgot password) stay non-critical so
	 * their response never reveals whether an email is registered.
	 */
	private async sendOtp(
		user: User,
		type: OtpType,
		req: Request,
		critical = false,
	) {
		const code = await this.otp.issue(user.id, type);

		if (!code) return;

		const options = { requestInfo: buildRequestInfo(req), critical };

		switch (type) {
			case OtpType.EMAIL_VERIFICATION:
				await this.mail.sendVerificationEmail(
					user.email,
					user.fullName,
					code,
					options,
				);
				break;
			case OtpType.LOGIN:
				await this.mail.sendLoginCodeEmail(
					user.email,
					user.fullName,
					code,
					options,
				);
				break;
			case OtpType.PASSWORD_RESET:
				await this.mail.sendPasswordResetEmail(
					user.email,
					user.fullName,
					code,
					options,
				);
				break;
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
