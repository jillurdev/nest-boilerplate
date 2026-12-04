import { Module } from "@nestjs/common";

import { AdminAuditModule } from "./audit/admin-audit.module";
import { AdminStatsModule } from "./stats/admin-stats.module";
import { AdminUsersModule } from "./users/admin-users.module";

/**
 * Everything under /admin/* — the Staff & Admin API.
 * Add new admin features as sub-folders (admin/orders, admin/reports ...)
 * and import their module here.
 */
@Module({
	imports: [AdminUsersModule, AdminStatsModule, AdminAuditModule],
})
export class AdminModule {}
