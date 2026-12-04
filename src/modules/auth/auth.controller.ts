import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	Post,
	Query,
	Req,
	Res,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { Request, Response } from "express";

import { CurrentUser, Public } from "@/common/decorators";
import { ApiAuth } from "@/common/swagger";

import { AuthService } from "./auth.service";
import { CheckUsernameDto } from "./dto/check-username.dto";
import { EmailDto } from "./dto/email.dto";
import { LoginDto } from "./dto/login.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import { RegisterDto } from "./dto/register.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import { VerifyOtpDto } from "./dto/verify-otp.dto";

/** Stricter limit (per IP) for endpoints that can be brute-forced or spammed. */
const STRICT = { default: { limit: 5, ttl: 60_000 } };

@ApiTags("Auth")
@Controller("auth")
export class AuthController {
	constructor(private readonly authService: AuthService) {}

	// ─── Sign up ──────────────────────────────────────────────────

	@ApiOperation({
		summary: "1. Register",
		description:
			"Creates the account and emails a 6-digit code (when REQUIRE_EMAIL_VERIFICATION=true).",
	})
	@Public()
	@Throttle(STRICT)
	@Post("register")
	register(@Body() dto: RegisterDto, @Req() req: Request) {
		return this.authService.register(dto, req);
	}

	@ApiOperation({
		summary: "2. Verify email (and log in)",
		description:
			"Confirms the 6-digit code and logs the user in immediately: cookies are set and the tokens are returned.",
	})
	@Public()
	@Throttle(STRICT)
	@HttpCode(HttpStatus.OK)
	@Post("verify-email")
	verifyEmail(
		@Body() dto: VerifyOtpDto,
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
	) {
		return this.authService.verifyEmail(dto, req, res);
	}

	@ApiOperation({ summary: "Resend the email verification code" })
	@Public()
	@Throttle(STRICT)
	@HttpCode(HttpStatus.OK)
	@Post("resend-otp")
	resendOtp(@Body() dto: EmailDto, @Req() req: Request) {
		return this.authService.resendVerificationOtp(dto, req);
	}

	@ApiOperation({ summary: "Is this username available?" })
	@Public()
	@Throttle({ default: { limit: 20, ttl: 60_000 } })
	@Get("check-username")
	checkUsername(@Query() dto: CheckUsernameDto) {
		return this.authService.checkUsername(dto);
	}

	// ─── Log in ───────────────────────────────────────────────────

	@ApiOperation({ summary: "Login with email + password" })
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

	@ApiOperation({
		summary: "Login with a code · step 1: request the code",
		description:
			"Passwordless login. Always answers 200, even for unknown emails.",
	})
	@Public()
	@Throttle(STRICT)
	@HttpCode(HttpStatus.OK)
	@Post("login/request-code")
	requestLoginCode(@Body() dto: EmailDto, @Req() req: Request) {
		return this.authService.requestLoginCode(dto, req);
	}

	@ApiOperation({ summary: "Login with a code · step 2: verify the code" })
	@Public()
	@Throttle(STRICT)
	@HttpCode(HttpStatus.OK)
	@Post("login/verify-code")
	verifyLoginCode(
		@Body() dto: VerifyOtpDto,
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
	) {
		return this.authService.verifyLoginCode(dto, req, res);
	}

	// ─── Session ──────────────────────────────────────────────────

	@ApiOperation({
		summary: "Refresh tokens",
		description:
			"Reads the refresh token from the cookie, or from `{ refreshToken }` for mobile clients. Rotates it.",
	})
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
	@ApiOperation({ summary: "Logout this device" })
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

	@ApiOperation({ summary: "Logout from every device" })
	@ApiAuth()
	@HttpCode(HttpStatus.OK)
	@Post("logout-all")
	logoutAll(
		@CurrentUser("id") userId: string,
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
	) {
		return this.authService.logoutAll(userId, req, res);
	}

	// ─── Forgot password ──────────────────────────────────────────

	@ApiOperation({ summary: "Forgot password · request a 6-digit code" })
	@Public()
	@Throttle(STRICT)
	@HttpCode(HttpStatus.OK)
	@Post("forgot-password")
	forgotPassword(@Body() dto: EmailDto, @Req() req: Request) {
		return this.authService.forgotPassword(dto, req);
	}

	@ApiOperation({
		summary: "Reset password with the code",
		description: "Logs the account out of every device.",
	})
	@Public()
	@Throttle(STRICT)
	@HttpCode(HttpStatus.OK)
	@Post("reset-password")
	resetPassword(@Body() dto: ResetPasswordDto, @Req() req: Request) {
		return this.authService.resetPassword(dto, req);
	}
}
