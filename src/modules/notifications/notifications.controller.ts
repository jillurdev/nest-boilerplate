import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	ParseUUIDPipe,
	Patch,
	Post,
	Query,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";

import { CurrentUser } from "@/common/decorators";
import { ApiAuth } from "@/common/swagger";

import { DevicesService } from "./devices.service";
import { ListNotificationsQueryDto } from "./dto/list-notifications-query.dto";
import {
	RegisterDeviceDto,
	UnregisterDeviceDto,
} from "./dto/register-device.dto";
import { NotificationsService } from "./notifications.service";

@ApiTags("Notifications")
@ApiAuth()
@Controller("notifications")
export class NotificationsController {
	constructor(
		private readonly notifications: NotificationsService,
		private readonly devices: DevicesService,
	) {}

	@ApiOperation({
		summary: "List my notifications",
		description: "`meta.unreadCount` is included for badges.",
	})
	@Get()
	list(
		@CurrentUser("id") userId: string,
		@Query() query: ListNotificationsQueryDto,
	) {
		return this.notifications.list(userId, query);
	}

	@ApiOperation({ summary: "Unread notification count" })
	@Get("unread-count")
	unreadCount(@CurrentUser("id") userId: string) {
		return this.notifications.unreadCount(userId);
	}

	@ApiOperation({ summary: "Mark all notifications as read" })
	@Patch("read-all")
	@HttpCode(HttpStatus.OK)
	markAllRead(@CurrentUser("id") userId: string) {
		return this.notifications.markAllRead(userId);
	}

	// ─── Push devices (declared before `:id` routes on purpose) ───

	@ApiOperation({ summary: "List my push devices" })
	@Get("devices")
	listDevices(@CurrentUser("id") userId: string) {
		return this.devices.list(userId);
	}

	@ApiOperation({
		summary: "Register / refresh a push token",
		description: "Call after login and whenever the FCM/APNs token changes.",
	})
	@Post("devices")
	@HttpCode(HttpStatus.OK)
	registerDevice(
		@CurrentUser("id") userId: string,
		@Body() dto: RegisterDeviceDto,
	) {
		return this.devices.register(userId, dto);
	}

	@ApiOperation({
		summary: "Remove a push token",
		description: "Call on logout so the device stops receiving pushes.",
	})
	@Delete("devices")
	@HttpCode(HttpStatus.OK)
	unregisterDevice(
		@CurrentUser("id") userId: string,
		@Body() dto: UnregisterDeviceDto,
	) {
		return this.devices.unregister(userId, dto.token);
	}

	@ApiOperation({ summary: "Mark one notification as read" })
	@Patch(":id/read")
	@HttpCode(HttpStatus.OK)
	markRead(
		@CurrentUser("id") userId: string,
		@Param("id", ParseUUIDPipe) id: string,
	) {
		return this.notifications.markRead(userId, id);
	}

	@ApiOperation({ summary: "Delete a notification" })
	@Delete(":id")
	@HttpCode(HttpStatus.OK)
	remove(
		@CurrentUser("id") userId: string,
		@Param("id", ParseUUIDPipe) id: string,
	) {
		return this.notifications.remove(userId, id);
	}
}
