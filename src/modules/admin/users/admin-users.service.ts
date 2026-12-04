import {
	ForbiddenException,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { Request } from "express";

import { AUDIT_ACTIONS } from "@/common/constants";
import { Role, UserStatus } from "@/common/enums";
import { paginate, respond } from "@/common/helpers";
import { AuthUser } from "@/common/interfaces/auth-user.interface";
import { AppMessages } from "@/common/messages/app.messages";
import { hashPassword } from "@/common/utils/hash.util";
import { getClientIp } from "@/common/utils/request.util";
import { ROLE_RANK } from "@/common/utils/role.util";
import { PrismaService } from "@/database/prisma/prisma.service";
import { adminUserSelect } from "@/database/selects/user.select";
import { AuditService } from "@/shared/audit/audit.service";

import { CreateUserDto } from "./dto/create-user.dto";
import { ListUsersQueryDto } from "./dto/list-users-query.dto";
import { UpdateUserRoleDto } from "./dto/update-user-role.dto";
import { UpdateUserStatusDto } from "./dto/update-user-status.dto";

@Injectable()
export class AdminUsersService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly audit: AuditService,
	) {}

	async list(query: ListUsersQueryDto) {
		const { search, role, status } = query;

		const where: Prisma.UserWhereInput = {
			...(role && { role }),
			...(status && { status }),
			...(search && {
				OR: [
					{ fullName: { contains: search, mode: "insensitive" } },
					{ email: { contains: search, mode: "insensitive" } },
					{ username: { contains: search, mode: "insensitive" } },
					{ phone: { contains: search } },
				],
			}),
		};

		const [items, total] = await this.prisma.$transaction([
			this.prisma.user.findMany({
				where,
				select: adminUserSelect,
				orderBy: { createdAt: query.sortOrder },
				skip: query.skip,
				take: query.limit,
			}),
			this.prisma.user.count({ where }),
		]);

		return paginate(items, total, query, AppMessages.user.listRetrieved);
	}

	async getById(id: string) {
		const user = await this.prisma.user.findUnique({
			where: { id },
			select: adminUserSelect,
		});

		if (!user) throw new NotFoundException(AppMessages.user.notFound);

		return respond(user, AppMessages.user.retrieved);
	}

	/** Creates an already-verified, ACTIVE account (e.g. onboarding a staff member). */
	async create(actor: AuthUser, dto: CreateUserDto, req: Request) {
		// You can only create users who rank strictly below you
		if (ROLE_RANK[dto.role] >= ROLE_RANK[actor.role]) {
			throw new ForbiddenException(AppMessages.user.cannotCreateRole);
		}

		await this.prisma.assertUserFieldsAvailable({
			email: dto.email,
			phone: dto.phone,
			username: dto.username,
		});

		const user = await this.prisma.user.create({
			data: {
				email: dto.email,
				username: dto.username,
				phone: dto.phone,
				fullName: dto.fullName,
				passwordHash: await hashPassword(dto.password),
				role: dto.role,
				status: UserStatus.ACTIVE,
				isVerified: true,
				emailVerifiedAt: new Date(),
				profile: { create: {} },
				settings: { create: {} },
			},
			select: adminUserSelect,
		});

		await this.audit.log({
			action: AUDIT_ACTIONS.ADMIN_USER_CREATED,
			actorId: actor.id,
			targetType: "User",
			targetId: user.id,
			metadata: { role: dto.role, email: dto.email },
			ipAddress: getClientIp(req),
		});

		return respond(user, AppMessages.user.created);
	}

	async updateStatus(
		actor: AuthUser,
		id: string,
		dto: UpdateUserStatusDto,
		req: Request,
	) {
		if (actor.id === id) {
			throw new ForbiddenException(AppMessages.user.cannotModifySelf);
		}

		const target = await this.prisma.findUserByIdOrThrow(id);

		this.assertCanManage(actor, target.role);

		const isActive = dto.status === UserStatus.ACTIVE;

		const updated = await this.prisma.$transaction(async tx => {
			const user = await tx.user.update({
				where: { id },
				data: {
					status: dto.status,
					statusReason: isActive ? null : (dto.reason ?? null),
					// Re-activating restores a self-deactivated account
					...(isActive && { deletedAt: null }),
					// Activating a never-verified account implies it is trusted
					...(isActive && !target.isVerified
						? { isVerified: true, emailVerifiedAt: new Date() }
						: {}),
				},
				select: adminUserSelect,
			});

			// Anything other than ACTIVE kicks the user out of every device
			if (!isActive) {
				await tx.session.updateMany({
					where: { userId: id, revokedAt: null },
					data: { revokedAt: new Date() },
				});
			}

			return user;
		});

		await this.audit.log({
			action: AUDIT_ACTIONS.ADMIN_USER_STATUS_CHANGED,
			actorId: actor.id,
			targetType: "User",
			targetId: id,
			metadata: {
				from: target.status,
				to: dto.status,
				reason: dto.reason ?? null,
			},
			ipAddress: getClientIp(req),
		});

		return respond(updated, AppMessages.user.statusUpdated);
	}

	/** Route is OWNER-only; takes effect immediately (role is read from the DB per request). */
	async updateRole(
		actor: AuthUser,
		id: string,
		dto: UpdateUserRoleDto,
		req: Request,
	) {
		if (actor.id === id) {
			throw new ForbiddenException(AppMessages.user.cannotChangeOwnRole);
		}

		const target = await this.prisma.findUserByIdOrThrow(id);

		this.assertCanManage(actor, target.role);

		const user = await this.prisma.user.update({
			where: { id },
			data: { role: dto.role },
			select: adminUserSelect,
		});

		await this.audit.log({
			action: AUDIT_ACTIONS.ADMIN_USER_ROLE_CHANGED,
			actorId: actor.id,
			targetType: "User",
			targetId: id,
			metadata: { from: target.role, to: dto.role },
			ipAddress: getClientIp(req),
		});

		return respond(user, AppMessages.user.roleUpdated);
	}

	// ─── Sessions ─────────────────────────────────────────────────

	async listSessions(id: string) {
		await this.prisma.findUserByIdOrThrow(id);

		const sessions = await this.prisma.session.findMany({
			where: { userId: id, revokedAt: null, expiresAt: { gt: new Date() } },
			orderBy: { lastUsedAt: "desc" },
			select: {
				id: true,
				deviceName: true,
				platform: true,
				ipAddress: true,
				lastUsedAt: true,
				createdAt: true,
				expiresAt: true,
			},
		});

		return respond(sessions, AppMessages.admin.sessionsRetrieved);
	}

	/** Force logout: revokes every session of a user. */
	async revokeSessions(actor: AuthUser, id: string, req: Request) {
		const target = await this.prisma.findUserByIdOrThrow(id);

		if (actor.id !== id) {
			this.assertCanManage(actor, target.role);
		}

		const { count } = await this.prisma.session.updateMany({
			where: { userId: id, revokedAt: null },
			data: { revokedAt: new Date() },
		});

		await this.audit.log({
			action: AUDIT_ACTIONS.ADMIN_USER_SESSIONS_REVOKED,
			actorId: actor.id,
			targetType: "User",
			targetId: id,
			metadata: { revoked: count },
			ipAddress: getClientIp(req),
		});

		return respond({ revoked: count }, AppMessages.admin.sessionsRevoked);
	}

	/** You can only manage users who rank strictly below you; OWNER is untouchable. */
	private assertCanManage(actor: AuthUser, targetRole: Role) {
		if (targetRole === Role.OWNER) {
			throw new ForbiddenException(AppMessages.user.cannotModifyOwner);
		}

		if (ROLE_RANK[targetRole] >= ROLE_RANK[actor.role]) {
			throw new ForbiddenException(AppMessages.user.cannotModifyEqualOrHigher);
		}
	}
}
