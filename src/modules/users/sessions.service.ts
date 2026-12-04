import { Injectable, NotFoundException } from "@nestjs/common";

import { AUDIT_ACTIONS } from "@/common/constants";
import { respond } from "@/common/helpers";
import { AppMessages } from "@/common/messages/app.messages";
import { PrismaService } from "@/database/prisma/prisma.service";
import { AuditService } from "@/shared/audit/audit.service";

/** "Where am I logged in?" — list and revoke my own sessions. */
@Injectable()
export class SessionsService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly audit: AuditService,
	) {}

	async list(userId: string, currentSessionId: string) {
		const sessions = await this.prisma.session.findMany({
			where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
			orderBy: { lastUsedAt: "desc" },
			select: {
				id: true,
				refreshTokenId: true,
				deviceName: true,
				platform: true,
				ipAddress: true,
				lastUsedAt: true,
				createdAt: true,
				expiresAt: true,
			},
		});

		// refreshTokenId is only used to flag the current device, never returned
		const items = sessions.map(({ refreshTokenId, ...session }) => ({
			...session,
			isCurrent: refreshTokenId === currentSessionId,
		}));

		return respond(items, AppMessages.session.listRetrieved);
	}

	async revoke(userId: string, sessionId: string) {
		const { count } = await this.prisma.session.updateMany({
			where: { id: sessionId, userId, revokedAt: null },
			data: { revokedAt: new Date() },
		});

		if (count === 0) {
			throw new NotFoundException(AppMessages.session.notFound);
		}

		await this.audit.log({
			action: AUDIT_ACTIONS.SESSION_REVOKED,
			actorId: userId,
			targetType: "Session",
			targetId: sessionId,
		});

		return respond(null, AppMessages.session.revoked);
	}

	/** "Log out all other devices" — keeps the current one. */
	async revokeOthers(userId: string, currentSessionId: string) {
		const { count } = await this.prisma.session.updateMany({
			where: {
				userId,
				revokedAt: null,
				refreshTokenId: { not: currentSessionId },
			},
			data: { revokedAt: new Date() },
		});

		return respond({ revoked: count }, AppMessages.session.othersRevoked);
	}
}
