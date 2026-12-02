import {
	Body,
	Controller,
	HttpCode,
	HttpStatus,
	Post,
	Req,
	Res,
} from "@nestjs/common";
import { ApiBearerAuth, ApiCookieAuth, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { Request, Response } from "express";

import { CurrentUser, Public } from "@/common/decorators";

import { AuthService } from "./auth.service";
import { EmailDto } from "./dto/email.dto";
import { LoginDto } from "./dto/login.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import { RegisterDto } from "./dto/register.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import { VerifyEmailDto } from "./dto/verify-email.dto";

/** Stricter limit (per IP) for endpoints that can be brute-forced or spammed. */
const STRICT = { default: { limit: 5, ttl: 60_000 } };

@ApiTags("Auth")
@Controller("auth")
export class AuthController {
	constructor(private readonly authService: AuthService) {}

	@Public()
	@Throttle(STRICT)
	@Post("register")
	register(@Body() dto: RegisterDto) {
		return this.authService.register(dto);
	}

	@Public()
	@Throttle(STRICT)
	@HttpCode(HttpStatus.OK)
	@Post("verify-email")
	verifyEmail(@Body() dto: VerifyEmailDto) {
		return this.authService.verifyEmail(dto);
	}

	@Public()
	@Throttle(STRICT)
	@HttpCode(HttpStatus.OK)
	@Post("resend-otp")
	resendOtp(@Body() dto: EmailDto) {
		return this.authService.resendVerificationOtp(dto);
	}

	@Public()
	@Throttle(STRICT)
	@HttpCode(HttpStatus.OK)
	@Post("login")
	login(
		@Body() dto: LoginDto,
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
	) {
		return this.authService.login(dto, req, res);
	}

	@Public()
	@HttpCode(HttpStatus.OK)
	@Post("refresh")
	refresh(
		@Body() dto: RefreshTokenDto,
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
	) {
		return this.authService.refresh(req, res, dto.refreshToken);
	}

	/** Public on purpose: it only needs the refresh token, so it works with an expired access token. */
	@Public()
	@HttpCode(HttpStatus.OK)
	@Post("logout")
	logout(
		@Body() dto: RefreshTokenDto,
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
	) {
		return this.authService.logout(req, res, dto.refreshToken);
	}

	@ApiBearerAuth()
	@ApiCookieAuth("accessToken")
	@HttpCode(HttpStatus.OK)
	@Post("logout-all")
	logoutAll(
		@CurrentUser("id") userId: string,
		@Res({ passthrough: true }) res: Response,
	) {
		return this.authService.logoutAll(userId, res);
	}

	@Public()
	@Throttle(STRICT)
	@HttpCode(HttpStatus.OK)
	@Post("forgot-password")
	forgotPassword(@Body() dto: EmailDto) {
		return this.authService.forgotPassword(dto);
	}

	@Public()
	@Throttle(STRICT)
	@HttpCode(HttpStatus.OK)
	@Post("reset-password")
	resetPassword(@Body() dto: ResetPasswordDto) {
		return this.authService.resetPassword(dto);
	}
}
