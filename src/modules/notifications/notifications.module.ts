import { Module } from "@nestjs/common";

import { DevicesService } from "./devices.service";
import { NotificationsController } from "./notifications.controller";
import { NotificationsService } from "./notifications.service";

@Module({
	controllers: [NotificationsController],
	providers: [NotificationsService, DevicesService],
	// Other modules call NotificationsService.notify(...)
	exports: [NotificationsService],
})
export class NotificationsModule {}
