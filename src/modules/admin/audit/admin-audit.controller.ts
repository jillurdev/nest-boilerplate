import { Controller, Get, Query } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";

import { Roles } from "@/common/decorators";
import { Role } from "@/common/enums";
import { ApiRoleAuth } from "@/common/swagger";

import { AdminAuditService } from "./admin-audit.service";
import { ListAuditLogsQueryDto } from "./dto/list-audit-logs-query.dto";

@ApiTags("Audit Logs")
@ApiRoleAuth("STAFF")
@Roles(Role.STAFF)
@Controller("admin/audit-logs")
export class AdminAuditController {
	constructor(private readonly auditService: AdminAuditService) {}

	@ApiOperation({
		summary: "Who did what, and when",
		description:
			"Filter by action prefix (`auth.`, `admin.`), actor, target or date range.",
	})
	@Get()
	list(@Query() query: ListAuditLogsQueryDto) {
		return this.auditService.list(query);
	}
}
