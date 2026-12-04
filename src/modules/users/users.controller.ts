import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	Patch,
	Post,
	Req,
	Res,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { Request, Response } from "express";

import { CurrentUser } from "@/common/decorators";
import { AuthUser } from "@/common/interfaces/auth-user.interface";
import { ApiAuth } from "@/common/swagger";
import { clearAuthCookies } from "@/common/utils/cookie.util";

import { ChangePasswordDto } from "./dto/change-password.dto";
import { ConfirmEmailChangeDto } from "./dto/confirm-email-change.dto";
import { DeactivateAccountDto } from "./dto/deactivate-account.dto";
import { RequestEmailChangeDto } from "./dto/request-email-change.dto";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { UpdateSettingsDto } from "./dto/update-settings.dto";
import { UsersService } from "./users.service";

@ApiTags("Profile")
@ApiAuth()
@Controller("users/me")
export class UsersController {
	constructor(private readonly usersService: UsersService) {}

	// ─── Profile ──────────────────────────────────────────────────

	@ApiOperation({ summary: "Get my profile (user + profile + settings)" })
	@Get()
	getMe(@CurrentUser("id") userId: string) {
		return this.usersService.getMe(userId);
	}

	@ApiOperation({
		summary: "Update my profile",
		description:
			"Send only the fields that changed. Send `null` to clear an optional field.",
	})
	@Patch()
	updateMe(@CurrentUser("id") userId: string, @Body() dto: UpdateProfileDto) {
		return this.usersService.updateMe(userId, dto);
	}

	// ─── Settings ─────────────────────────────────────────────────

	@ApiOperation({ summary: "Get my settings (language, theme, notifications)" })
	@Get("settings")
	getSettings(@CurrentUser("id") userId: string) {
		return this.usersService.getSettings(userId);
	}

	@ApiOperation({ summary: "Update my settings" })
	@Patch("settings")
	updateSettings(
		@CurrentUser("id") userId: string,
		@Body() dto: UpdateSettingsDto,
	) {
		return this.usersService.updateSettings(userId, dto);
	}

	// ─── Password ─────────────────────────────────────────────────

	@ApiOperation({
		summary: "Change my password",
		description: "Logs the user out of every device.",
	})
	@Patch("password")
	@HttpCode(HttpStatus.OK)
	async changePassword(
		@CurrentUser("id") userId: string,
		@Body() dto: ChangePasswordDto,
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
	) {
		const result = await this.usersService.changePassword(userId, dto, req);
		clearAuthCookies(res);
		return result;
	}

	// ─── Email change ─────────────────────────────────────────────

	@ApiOperation({
		summary: "Change email · step 1: send a code to the new address",
	})
	@Post("email/request-change")
	@HttpCode(HttpStatus.OK)
	requestEmailChange(
		@CurrentUser("id") userId: string,
		@Body() dto: RequestEmailChangeDto,
		@Req() req: Request,
	) {
		return this.usersService.requestEmailChange(userId, dto, req);
	}

	@ApiOperation({ summary: "Change email · step 2: confirm with the code" })
	@Post("email/confirm-change")
	@HttpCode(HttpStatus.OK)
	confirmEmailChange(
		@CurrentUser("id") userId: string,
		@Body() dto: ConfirmEmailChangeDto,
		@Req() req: Request,
	) {
		return this.usersService.confirmEmailChange(userId, dto, req);
	}

	// ─── Deactivate ───────────────────────────────────────────────

	@ApiOperation({
		summary: "Deactivate my account",
		description:
			"Soft delete: logs out every device. An admin can re-activate the account.",
	})
	@Post("deactivate")
	@HttpCode(HttpStatus.OK)
	async deactivate(
		@CurrentUser() actor: AuthUser,
		@Body() dto: DeactivateAccountDto,
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
	) {
		const result = await this.usersService.deactivate(actor, dto, req);
		clearAuthCookies(res);
		return result;
	}
}
