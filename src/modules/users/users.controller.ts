import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	ParseUUIDPipe,
	Patch,
	Query,
	Res,
} from "@nestjs/common";
import { ApiBearerAuth, ApiCookieAuth, ApiTags } from "@nestjs/swagger";
import { Response } from "express";

import { CurrentUser, Roles } from "@/common/decorators";
import { Role } from "@/common/enums";
import { AuthUser } from "@/common/interfaces/auth-user.interface";
import { clearAuthCookies } from "@/common/utils/cookie.util";

import { ChangePasswordDto } from "./dto/change-password.dto";
import { ListUsersQueryDto } from "./dto/list-users-query.dto";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { UpdateUserStatusDto } from "./dto/update-user-status.dto";
import { UsersService } from "./users.service";

@ApiTags("Users")
@ApiBearerAuth()
@ApiCookieAuth("accessToken")
@Controller("users")
export class UsersController {
	constructor(private readonly usersService: UsersService) {}

	// ─── Current user (declared before `:id` routes on purpose) ───

	@Get("me")
	getMe(@CurrentUser("id") userId: string) {
		return this.usersService.getMe(userId);
	}

	@Patch("me")
	updateMe(@CurrentUser("id") userId: string, @Body() dto: UpdateProfileDto) {
		return this.usersService.updateMe(userId, dto);
	}

	@Patch("me/password")
	@HttpCode(HttpStatus.OK)
	async changePassword(
		@CurrentUser("id") userId: string,
		@Body() dto: ChangePasswordDto,
		@Res({ passthrough: true }) res: Response,
	) {
		const result = await this.usersService.changePassword(userId, dto);
		clearAuthCookies(res);
		return result;
	}

	// ─── Admin ────────────────────────────────────────────────────

	@Roles(Role.ADMIN)
	@Get()
	list(@Query() query: ListUsersQueryDto) {
		return this.usersService.list(query);
	}

	@Roles(Role.ADMIN)
	@Get(":id")
	getById(@Param("id", ParseUUIDPipe) id: string) {
		return this.usersService.getById(id);
	}

	@Roles(Role.ADMIN)
	@Patch(":id/status")
	updateStatus(
		@CurrentUser() actor: AuthUser,
		@Param("id", ParseUUIDPipe) id: string,
		@Body() dto: UpdateUserStatusDto,
	) {
		return this.usersService.updateStatus(actor, id, dto);
	}
}
