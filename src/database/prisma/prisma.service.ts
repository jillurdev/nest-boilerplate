import {
	Injectable,
	Logger,
	NotFoundException,
	OnModuleDestroy,
	OnModuleInit,
} from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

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

	async userExistsByEmail(email: string) {
		return (await this.user.count({ where: { email } })) > 0;
	}

	async userExistsByPhone(phone: string) {
		return (await this.user.count({ where: { phone } })) > 0;
	}
}
