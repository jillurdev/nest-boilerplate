import { Module } from "@nestjs/common";

import { AuthModule } from "@/modules/auth/auth.module";
import { NotificationsModule } from "@/modules/notifications/notifications.module";

import { SessionsController } from "./sessions.controller";
import { SessionsService } from "./sessions.service";
import { UsersController } from "./users.controller";
import { UsersService } from "./users.service";

@Module({
	imports: [AuthModule, NotificationsModule],
	controllers: [UsersController, SessionsController],
	providers: [UsersService, SessionsService],
	exports: [UsersService],
})
export class UsersModule {}
