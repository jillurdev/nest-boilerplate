import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";

import { NotificationsModule } from "@/modules/notifications/notifications.module";

import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { OtpService } from "./otp.service";
import { JwtStrategy } from "./strategies/jwt.strategy";

@Module({
	imports: [
		PassportModule,
		// Secrets/expiry are passed per call in AuthService (access vs refresh)
		JwtModule.register({}),
		NotificationsModule,
	],
	controllers: [AuthController],
	providers: [AuthService, OtpService, JwtStrategy],
	// OtpService is reused by UsersModule (email change)
	exports: [AuthService, OtpService],
})
export class AuthModule {}
