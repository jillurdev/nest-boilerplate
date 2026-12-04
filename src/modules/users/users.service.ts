import {
	BadRequestException,
	ForbiddenException,
	HttpException,
	HttpStatus,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { Request } from "express";

import { AUDIT_ACTIONS } from "@/common/constants";
import { NotificationType, OtpType, Role, UserStatus } from "@/common/enums";
import { respond } from "@/common/helpers";
import { AuthUser } from "@/common/interfaces/auth-user.interface";
import { AppMessages } from "@/common/messages/app.messages";
import { comparePassword, hashPassword } from "@/common/utils/hash.util";
import { getClientIp } from "@/common/utils/request.util";
import { PrismaService } from "@/database/prisma/prisma.service";
import {
	meUserSelect,
	publicUserSelect,
	settingsSelect,
} from "@/database/selects/user.select";
import { OtpService } from "@/modules/auth/otp.service";
import { NotificationsService } from "@/modules/notifications/notifications.service";
import { AuditService } from "@/shared/audit/audit.service";
import { buildRequestInfo } from "@/common/utils/request-info.util";
import { MailService } from "@/shared/mail/mail.service";

import { ChangePasswordDto } from "./dto/change-password.dto";
import { ConfirmEmailChangeDto } from "./dto/confirm-email-change.dto";
import { DeactivateAccountDto } from "./dto/deactivate-account.dto";
import { RequestEmailChangeDto } from "./dto/request-email-change.dto";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { UpdateSettingsDto } from "./dto/update-settings.dto";

/** Everything a logged-in user can do with their OWN account. */
@Injectable()
export class UsersService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly otp: OtpService,
		private readonly mail: MailService,
		private readonly audit: AuditService,
		private readonly notifications: NotificationsService,
	) {}

	// ═══════════════════════════════════════════════════════════════
	// Profile
	// ═══════════════════════════════════════════════════════════════

	async getMe(userId: string) {
		const user = await this.prisma.user.findUnique({
			where: { id: userId },
			select: meUserSelect,
		});

		if (!user) throw new NotFoundException(AppMessages.user.notFound);

		return respond(user, AppMessages.user.retrieved);
	}

	async updateMe(userId: string, dto: UpdateProfileDto) {
		await this.prisma.assertUserFieldsAvailable(
			{ phone: dto.phone, username: dto.username },
			userId,
		);

		// Account fields live on User, personal details on Profile
		const profileData: Prisma.ProfileUpdateInput = {
			bio: dto.bio,
			dateOfBirth: dto.dateOfBirth,
			gender: dto.gender,
			country: dto.country,
			city: dto.city,
			address: dto.address,
			website: dto.website,
		};

		const user = await this.prisma.user.update({
			where: { id: userId },
			data: {
				// fullName is required: ignore `null`, only apply a real value
				fullName: dto.fullName ?? undefined,
				username: dto.username,
				phone: dto.phone,
				avatarUrl: dto.avatarUrl,
				profile: {
					upsert: {
						create: profileData as Prisma.ProfileCreateWithoutUserInput,
						update: profileData,
					},
				},
			},
			select: meUserSelect,
		});

		return respond(user, AppMessages.user.updated);
	}

	// ═══════════════════════════════════════════════════════════════
	// Settings
	// ═══════════════════════════════════════════════════════════════

	async getSettings(userId: string) {
		const settings = await this.prisma.userSettings.upsert({
			where: { userId },
			create: { userId },
			update: {},
			select: settingsSelect,
		});

		return respond(settings, AppMessages.user.settingsRetrieved);
	}

	async updateSettings(userId: string, dto: UpdateSettingsDto) {
		const settings = await this.prisma.userSettings.upsert({
			where: { userId },
			create: { userId, ...dto },
			update: dto,
			select: settingsSelect,
		});

		return respond(settings, AppMessages.user.settingsUpdated);
	}

	// ═══════════════════════════════════════════════════════════════
	// Password
	// ═══════════════════════════════════════════════════════════════

	/** Changes the password and revokes every session (forces a fresh login). */
	async changePassword(userId: string, dto: ChangePasswordDto, req: Request) {
		const user = await this.prisma.findUserByIdOrThrow(userId);

		if (!(await comparePassword(dto.currentPassword, user.passwordHash))) {
			throw new BadRequestException(AppMessages.user.incorrectPassword);
		}

		if (dto.currentPassword === dto.newPassword) {
			throw new BadRequestException(AppMessages.user.passwordSameAsOld);
		}

		const passwordHash = await hashPassword(dto.newPassword);

		await this.prisma.$transaction([
			this.prisma.user.update({
				where: { id: userId },
				data: { passwordHash },
			}),
			this.prisma.session.updateMany({
				where: { userId, revokedAt: null },
				data: { revokedAt: new Date() },
			}),
		]);

		await this.audit.log({
			action: AUDIT_ACTIONS.PASSWORD_CHANGED,
			actorId: userId,
			targetType: "User",
			targetId: userId,
			ipAddress: getClientIp(req),
		});
		await this.notifications.notify(userId, {
			type: NotificationType.SECURITY,
			title: AppMessages.notification.passwordChangedTitle,
			body: AppMessages.notification.passwordChangedBody,
		});
		void this.mail.sendPasswordChangedEmail(
			user.email,
			user.fullName,
			buildRequestInfo(req),
		);

		return respond(null, AppMessages.user.passwordChanged);
	}

	// ═══════════════════════════════════════════════════════════════
	// Email change (code is sent to the NEW address)
	// ═══════════════════════════════════════════════════════════════

	async requestEmailChange(
		userId: string,
		dto: RequestEmailChangeDto,
		req: Request,
	) {
		const user = await this.prisma.findUserByIdOrThrow(userId);

		if (!(await comparePassword(dto.password, user.passwordHash))) {
			throw new BadRequestException(AppMessages.user.incorrectPassword);
		}

		if (dto.newEmail === user.email) {
			throw new BadRequestException(AppMessages.user.emailChangeSame);
		}

		await this.prisma.assertUserFieldsAvailable(
			{ email: dto.newEmail },
			userId,
		);

		const code = await this.otp.issue(
			userId,
			OtpType.EMAIL_CHANGE,
			dto.newEmail,
		);

		if (!code) {
			throw new HttpException(
				AppMessages.auth.otpCooldown,
				HttpStatus.TOO_MANY_REQUESTS,
			);
		}

		await this.mail.sendEmailChangeCode(dto.newEmail, user.fullName, code, {
			requestInfo: buildRequestInfo(req),
			critical: true,
		});

		return respond(
			{ newEmail: dto.newEmail },
			AppMessages.user.emailChangeSent,
		);
	}

	async confirmEmailChange(
		userId: string,
		dto: ConfirmEmailChangeDto,
		req: Request,
	) {
		const { target: newEmail } = await this.otp.verify(
			userId,
			OtpType.EMAIL_CHANGE,
			dto.otp,
		);

		if (!newEmail) {
			throw new BadRequestException(AppMessages.auth.otpInvalid);
		}

		// Someone may have registered this address while the code was pending
		await this.prisma.assertUserFieldsAvailable({ email: newEmail }, userId);

		const before = await this.prisma.findUserByIdOrThrow(userId);

		const user = await this.prisma.user.update({
			where: { id: userId },
			data: { email: newEmail, isVerified: true, emailVerifiedAt: new Date() },
			select: publicUserSelect,
		});

		await this.audit.log({
			action: AUDIT_ACTIONS.EMAIL_CHANGED,
			actorId: userId,
			targetType: "User",
			targetId: userId,
			metadata: { from: before.email, to: newEmail },
			ipAddress: getClientIp(req),
		});
		await this.notifications.notify(userId, {
			type: NotificationType.SECURITY,
			title: AppMessages.notification.emailChangedTitle,
			body: AppMessages.notification.emailChangedBody,
		});

		return respond(user, AppMessages.user.emailChanged);
	}

	// ═══════════════════════════════════════════════════════════════
	// Deactivate account
	// ═══════════════════════════════════════════════════════════════

	/**
	 * Soft-deletes the account: status DEACTIVATED, all sessions revoked.
	 * Data is kept; an admin can re-activate it from the Staff & Admin API.
	 */
	async deactivate(actor: AuthUser, dto: DeactivateAccountDto, req: Request) {
		if (actor.role === Role.OWNER) {
			throw new ForbiddenException(AppMessages.user.ownerCannotDeactivate);
		}

		const user = await this.prisma.findUserByIdOrThrow(actor.id);

		if (!(await comparePassword(dto.password, user.passwordHash))) {
			throw new BadRequestException(AppMessages.user.incorrectPassword);
		}

		await this.prisma.$transaction([
			this.prisma.user.update({
				where: { id: actor.id },
				data: {
					status: UserStatus.DEACTIVATED,
					statusReason: "Deactivated by the user",
					deletedAt: new Date(),
				},
			}),
			this.prisma.session.updateMany({
				where: { userId: actor.id, revokedAt: null },
				data: { revokedAt: new Date() },
			}),
			this.prisma.deviceToken.deleteMany({ where: { userId: actor.id } }),
		]);

		await this.audit.log({
			action: AUDIT_ACTIONS.ACCOUNT_DEACTIVATED,
			actorId: actor.id,
			targetType: "User",
			targetId: actor.id,
			ipAddress: getClientIp(req),
		});

		return respond(null, AppMessages.user.deactivated);
	}
}
