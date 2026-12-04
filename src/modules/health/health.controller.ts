import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";

import { Public } from "@/common/decorators";
import { respond } from "@/common/helpers";
import { configs } from "@/config";
import { PrismaService } from "@/database/prisma/prisma.service";

@ApiTags("Health")
@Controller("health")
export class HealthController {
	constructor(private readonly prisma: PrismaService) {}

	/** Liveness + database check, handy for Docker / load balancers. */
	@ApiOperation({ summary: "Server and database health" })
	@Public()
	@SkipThrottle()
	@Get()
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
