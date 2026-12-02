import {
	BadRequestException,
	ForbiddenException,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { Role, UserStatus } from "@/common/enums";
import { paginate, respond } from "@/common/helpers";
import { AuthUser } from "@/common/interfaces/auth-user.interface";
import { AppMessages } from "@/common/messages/app.messages";
import { comparePassword, hashPassword } from "@/common/utils/hash.util";
import { PrismaService } from "@/database/prisma/prisma.service";

import { ChangePasswordDto } from "./dto/change-password.dto";
import { ListUsersQueryDto } from "./dto/list-users-query.dto";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { UpdateUserStatusDto } from "./dto/update-user-status.dto";
import { publicUserSelect } from "./users.select";

@Injectable()
export class UsersService {
	constructor(private readonly prisma: PrismaService) {}

	// ─── Current user ─────────────────────────────────────────────

	async getMe(userId: string) {
		return respond(
			await this.findPublicOrThrow(userId),
			AppMessages.user.retrieved,
		);
	}

	async updateMe(userId: string, dto: UpdateProfileDto) {
		if (dto.phone) {
			const owner = await this.prisma.user.findUnique({
				where: { phone: dto.phone },
				select: { id: true },
			});

			if (owner && owner.id !== userId) {
				throw new BadRequestException(AppMessages.user.phoneExists);
			}
		}

		const user = await this.prisma.user.update({
			where: { id: userId },
			data: dto,
			select: publicUserSelect,
		});

		return respond(user, AppMessages.user.updated);
	}

	/** Changes the password and revokes every session (forces a fresh login). */
	async changePassword(userId: string, dto: ChangePasswordDto) {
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

		return respond(null, AppMessages.user.passwordChanged);
	}

	// ─── Admin ────────────────────────────────────────────────────

	async list(query: ListUsersQueryDto) {
		const { search, role, status } = query;

		const where: Prisma.UserWhereInput = {
			...(role && { role }),
			...(status && { status }),
			...(search && {
				OR: [
					{ fullName: { contains: search, mode: "insensitive" } },
					{ email: { contains: search, mode: "insensitive" } },
					{ phone: { contains: search } },
				],
			}),
		};

		const [items, total] = await this.prisma.$transaction([
			this.prisma.user.findMany({
				where,
				select: publicUserSelect,
				orderBy: { createdAt: query.sortOrder },
				skip: query.skip,
				take: query.limit,
			}),
			this.prisma.user.count({ where }),
		]);

		return paginate(items, total, query, AppMessages.user.listRetrieved);
	}

	async getById(id: string) {
		return respond(
			await this.findPublicOrThrow(id),
			AppMessages.user.retrieved,
		);
	}

	async updateStatus(actor: AuthUser, id: string, dto: UpdateUserStatusDto) {
		if (actor.id === id) {
			throw new ForbiddenException(AppMessages.user.cannotModifySelf);
		}

		const target = await this.prisma.findUserByIdOrThrow(id);

		if (target.role === Role.OWNER) {
			throw new ForbiddenException(AppMessages.user.cannotModifyOwner);
		}

		if (target.role === Role.ADMIN && actor.role !== Role.OWNER) {
			throw new ForbiddenException(AppMessages.user.cannotModifyAdmin);
		}

		const updated = await this.prisma.$transaction(async tx => {
			const user = await tx.user.update({
				where: { id },
				data: {
					status: dto.status,
					statusReason:
						dto.status === UserStatus.ACTIVE ? null : (dto.reason ?? null),
					// Activating a never-verified account implies it is trusted
					...(dto.status === UserStatus.ACTIVE && !target.isVerified
						? { isVerified: true, emailVerifiedAt: new Date() }
						: {}),
				},
				select: publicUserSelect,
			});

			// Anything other than ACTIVE kicks the user out of every device
			if (dto.status !== UserStatus.ACTIVE) {
				await tx.session.updateMany({
					where: { userId: id, revokedAt: null },
					data: { revokedAt: new Date() },
				});
			}

			return user;
		});

		return respond(updated, AppMessages.user.statusUpdated);
	}

	// ─── Internal ─────────────────────────────────────────────────

	private async findPublicOrThrow(id: string) {
		const user = await this.prisma.user.findUnique({
			where: { id },
			select: publicUserSelect,
		});

		if (!user) throw new NotFoundException(AppMessages.user.notFound);

		return user;
	}
}
