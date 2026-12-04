import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { paginate } from "@/common/helpers";
import { AppMessages } from "@/common/messages/app.messages";
import { PrismaService } from "@/database/prisma/prisma.service";

import { ListAuditLogsQueryDto } from "./dto/list-audit-logs-query.dto";

@Injectable()
export class AdminAuditService {
	constructor(private readonly prisma: PrismaService) {}

	async list(query: ListAuditLogsQueryDto) {
		const { action, actorId, targetId, from, to, search } = query;

		const where: Prisma.AuditLogWhereInput = {
			...(action && { action: { startsWith: action } }),
			...(actorId && { actorId }),
			...(targetId && { targetId }),
			...((from || to) && {
				createdAt: { ...(from && { gte: from }), ...(to && { lte: to }) },
			}),
			...(search && {
				OR: [
					{ action: { contains: search, mode: "insensitive" } },
					{ actor: { email: { contains: search, mode: "insensitive" } } },
				],
			}),
		};

		const [items, total] = await this.prisma.$transaction([
			this.prisma.auditLog.findMany({
				where,
				orderBy: { createdAt: query.sortOrder },
				skip: query.skip,
				take: query.limit,
				include: {
					actor: {
						select: { id: true, fullName: true, email: true, role: true },
					},
				},
			}),
			this.prisma.auditLog.count({ where }),
		]);

		return paginate(items, total, query, AppMessages.admin.auditRetrieved);
	}
}
