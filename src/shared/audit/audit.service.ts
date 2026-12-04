import { Injectable, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { AuditAction } from "@/common/constants";
import { PrismaService } from "@/database/prisma/prisma.service";

export interface AuditEntry {
	action: AuditAction;
	actorId?: string | null;
	targetType?: string;
	targetId?: string;
	metadata?: Prisma.InputJsonValue;
	ipAddress?: string;
}

/** Append-only record of who did what. Never throws: auditing must not break a request. */
@Injectable()
export class AuditService {
	private readonly logger = new Logger(AuditService.name);

	constructor(private readonly prisma: PrismaService) {}

	async log(entry: AuditEntry): Promise<void> {
		try {
			await this.prisma.auditLog.create({
				data: {
					action: entry.action,
					actorId: entry.actorId ?? null,
					targetType: entry.targetType,
					targetId: entry.targetId,
					metadata: entry.metadata,
					ipAddress: entry.ipAddress,
				},
			});
		} catch (error) {
			this.logger.error(
				`Failed to write audit log "${entry.action}"`,
				error instanceof Error ? error.stack : String(error),
			);
		}
	}
}
