import { Controller, Get } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";

import { Public } from "@/common/decorators";
import { respond } from "@/common/helpers";
import { configs } from "@/config";
import { PrismaService } from "@/database/prisma/prisma.service";

@ApiTags("Health")
@Controller()
export class AppController {
	constructor(private readonly prisma: PrismaService) {}

	/** Liveness + database check, handy for Docker / load balancers. */
	@Public()
	@SkipThrottle()
	@Get("health")
	async check() {
		await this.prisma.$queryRaw`SELECT 1`;

		return respond(
			{
				status: "ok",
				database: "up",
				uptime: Math.round(process.uptime()),
				environment: configs.app.env,
			},
			"Server is running",
		);
	}
}
