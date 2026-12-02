import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";

import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { OtpService } from "./otp.service";
import { JwtStrategy } from "./strategies/jwt.strategy";

@Module({
	imports: [
		PassportModule,
		// Secrets/expiry are passed per call in AuthService (access vs refresh)
		JwtModule.register({}),
	],
	controllers: [AuthController],
	providers: [AuthService, OtpService, JwtStrategy],
	exports: [AuthService],
})
export class AuthModule {}
