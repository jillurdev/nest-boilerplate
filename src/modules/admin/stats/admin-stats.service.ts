import { Injectable } from "@nestjs/common";

import { respond } from "@/common/helpers";
import { AppMessages } from "@/common/messages/app.messages";
import { PrismaService } from "@/database/prisma/prisma.service";

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class AdminStatsService {
	constructor(private readonly prisma: PrismaService) {}

	async overview() {
		const now = Date.now();
		const since = (days: number) => new Date(now - days * DAY_MS);

		const [
			totalUsers,
			verifiedUsers,
			newLast24h,
			newLast7d,
			newLast30d,
			activeSessions,
			byStatus,
			byRole,
			signups,
		] = await Promise.all([
			this.prisma.user.count(),
			this.prisma.user.count({ where: { isVerified: true } }),
			this.prisma.user.count({ where: { createdAt: { gte: since(1) } } }),
			this.prisma.user.count({ where: { createdAt: { gte: since(7) } } }),
			this.prisma.user.count({ where: { createdAt: { gte: since(30) } } }),
			this.prisma.session.count({
				where: { revokedAt: null, expiresAt: { gt: new Date() } },
			}),
			this.prisma.user.groupBy({ by: ["status"], _count: { _all: true } }),
			this.prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
			this.prisma.$queryRaw<{ day: Date; count: bigint }[]>`
				SELECT date_trunc('day', "createdAt") AS day, COUNT(*)::bigint AS count
				FROM users
				WHERE "createdAt" >= ${since(14)}
				GROUP BY 1
				ORDER BY 1
			`,
		]);

		return respond(
			{
				users: {
					total: totalUsers,
					verified: verifiedUsers,
					newLast24h,
					newLast7d,
					newLast30d,
				},
				activeSessions,
				byStatus: Object.fromEntries(
					byStatus.map(row => [row.status, row._count._all]),
				),
				byRole: Object.fromEntries(
					byRole.map(row => [row.role, row._count._all]),
				),
				// Days with no signups are simply absent
				signupsLast14Days: signups.map(row => ({
					date: row.day.toISOString().slice(0, 10),
					count: Number(row.count),
				})),
			},
			AppMessages.admin.statsRetrieved,
		);
	}
}
