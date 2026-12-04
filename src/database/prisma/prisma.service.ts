import {
	ConflictException,
	Injectable,
	Logger,
	NotFoundException,
	OnModuleDestroy,
	OnModuleInit,
} from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "@prisma/client";

import { AppMessages } from "@/common/messages/app.messages";
import { configs } from "@/config";

@Injectable()
export class PrismaService
	extends PrismaClient
	implements OnModuleInit, OnModuleDestroy
{
	private readonly logger = new Logger(PrismaService.name);

	constructor() {
		super({
			adapter: new PrismaPg({ connectionString: configs.database.url }),
		});
	}

	async onModuleInit() {
		await this.$connect();
		this.logger.log("Database connected");
	}

	async onModuleDestroy() {
		await this.$disconnect();
		this.logger.log("Database disconnected");
	}

	// ─── Small reusable query helpers ─────────────────────────────
	// Add helpers here only when several modules need them.

	async findUserByIdOrThrow(id: string) {
		const user = await this.user.findUnique({ where: { id } });

		if (!user) throw new NotFoundException(AppMessages.user.notFound);

		return user;
	}

	findUserByEmail(email: string) {
		return this.user.findUnique({ where: { email } });
	}

	/**
	 * Throws a 409 with a friendly message if the email / phone / username is
	 * already used by another account. Pass `excludeUserId` when updating.
	 */
	async assertUserFieldsAvailable(
		fields: {
			email?: string | null;
			phone?: string | null;
			username?: string | null;
		},
		excludeUserId?: string,
	) {
		const or: Prisma.UserWhereInput[] = [];

		if (fields.email) or.push({ email: fields.email });
		if (fields.phone) or.push({ phone: fields.phone });
		if (fields.username) or.push({ username: fields.username });

		if (!or.length) return;

		const found = await this.user.findMany({
			where: {
				OR: or,
				...(excludeUserId && { id: { not: excludeUserId } }),
			},
			select: { email: true, phone: true, username: true },
		});

		for (const other of found) {
			if (fields.email && other.email === fields.email) {
				throw new ConflictException(AppMessages.user.emailExists);
			}
			if (fields.phone && other.phone === fields.phone) {
				throw new ConflictException(AppMessages.user.phoneExists);
			}
			if (fields.username && other.username === fields.username) {
				throw new ConflictException(AppMessages.user.usernameExists);
			}
		}
	}
}
