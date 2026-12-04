import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";

import { Roles } from "@/common/decorators";
import { Role } from "@/common/enums";
import { ApiRoleAuth } from "@/common/swagger";

import { AdminStatsService } from "./admin-stats.service";

@ApiTags("Dashboard")
@ApiRoleAuth("STAFF")
@Roles(Role.STAFF)
@Controller("admin/stats")
export class AdminStatsController {
	constructor(private readonly statsService: AdminStatsService) {}

	@ApiOperation({
		summary: "Dashboard numbers",
		description:
			"User totals, signups (24h / 7d / 30d + daily chart), users by status and role, active sessions.",
	})
	@Get()
	overview() {
		return this.statsService.overview();
	}
}
