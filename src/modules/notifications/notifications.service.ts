import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { NotificationType } from "@/common/enums";
import { paginate, respond } from "@/common/helpers";
import { AppMessages } from "@/common/messages/app.messages";
import { PrismaService } from "@/database/prisma/prisma.service";

import { ListNotificationsQueryDto } from "./dto/list-notifications-query.dto";

export interface NotifyInput {
	type?: NotificationType;
	title: string;
	body: string;
	data?: Prisma.InputJsonValue;
}

@Injectable()
export class NotificationsService {
	private readonly logger = new Logger(NotificationsService.name);

	constructor(private readonly prisma: PrismaService) {}

	// ─── Used by other modules ────────────────────────────────────

	/**
	 * Creates an in-app notification. Never throws — a failed notification
	 * must not break the action that triggered it.
	 * (This is also the place to hook push sending, e.g. Firebase.)
	 */
	async notify(userId: string, input: NotifyInput): Promise<void> {
		try {
			await this.prisma.notification.create({
				data: {
					userId,
					type: input.type ?? NotificationType.SYSTEM,
					title: input.title,
					body: input.body,
					data: input.data,
				},
			});
		} catch (error) {
			this.logger.error(
				`Failed to create notification for user ${userId}`,
				error instanceof Error ? error.stack : String(error),
			);
		}
	}

	// ─── Endpoints ────────────────────────────────────────────────

	async list(userId: string, query: ListNotificationsQueryDto) {
		const where: Prisma.NotificationWhereInput = {
			userId,
			...(query.type && { type: query.type }),
			...(query.unreadOnly && { readAt: null }),
		};

		const [items, total, unreadCount] = await this.prisma.$transaction([
			this.prisma.notification.findMany({
				where,
				orderBy: { createdAt: query.sortOrder },
				skip: query.skip,
				take: query.limit,
			}),
			this.prisma.notification.count({ where }),
			this.prisma.notification.count({ where: { userId, readAt: null } }),
		]);

		const page = paginate(
			items,
			total,
			query,
			AppMessages.notification.listRetrieved,
		);

		return respond(page.data, page.message, { ...page.meta, unreadCount });
	}

	async unreadCount(userId: string) {
		const count = await this.prisma.notification.count({
			where: { userId, readAt: null },
		});

		return respond({ count }, AppMessages.notification.unreadCount);
	}

	async markRead(userId: string, id: string) {
		await this.assertOwned(userId, id);

		await this.prisma.notification.updateMany({
			where: { id, userId, readAt: null },
			data: { readAt: new Date() },
		});

		return respond(null, AppMessages.notification.markedRead);
	}

	async markAllRead(userId: string) {
		const { count } = await this.prisma.notification.updateMany({
			where: { userId, readAt: null },
			data: { readAt: new Date() },
		});

		return respond({ updated: count }, AppMessages.notification.allMarkedRead);
	}

	async remove(userId: string, id: string) {
		await this.assertOwned(userId, id);

		await this.prisma.notification.delete({ where: { id } });

		return respond(null, AppMessages.notification.deleted);
	}

	private async assertOwned(userId: string, id: string) {
		const found = await this.prisma.notification.findFirst({
			where: { id, userId },
			select: { id: true },
		});

		if (!found) {
			throw new NotFoundException(AppMessages.notification.notFound);
		}
	}
}
