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
	Req,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { Request } from "express";

import { CurrentUser, Roles } from "@/common/decorators";
import { Role } from "@/common/enums";
import { AuthUser } from "@/common/interfaces/auth-user.interface";
import { ApiRoleAuth } from "@/common/swagger";

import { AdminUsersService } from "./admin-users.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { ListUsersQueryDto } from "./dto/list-users-query.dto";
import { UpdateUserRoleDto } from "./dto/update-user-role.dto";
import { UpdateUserStatusDto } from "./dto/update-user-status.dto";

/** STAFF can read; ADMIN can create users and change status; only OWNER can change roles. */
@ApiTags("Users Management")
@Roles(Role.STAFF)
@Controller("admin/users")
export class AdminUsersController {
	constructor(private readonly adminUsersService: AdminUsersService) {}

	@ApiOperation({ summary: "List users (paginated, searchable, filterable)" })
	@ApiRoleAuth("STAFF")
	@Get()
	list(@Query() query: ListUsersQueryDto) {
		return this.adminUsersService.list(query);
	}

	@ApiOperation({
		summary: "Create a user",
		description:
			"Creates an already-verified ACTIVE account. You can only create roles below your own.",
	})
	@ApiRoleAuth("ADMIN")
	@Roles(Role.ADMIN)
	@Post()
	create(
		@CurrentUser() actor: AuthUser,
		@Body() dto: CreateUserDto,
		@Req() req: Request,
	) {
		return this.adminUsersService.create(actor, dto, req);
	}

	@ApiOperation({ summary: "Get a user by id" })
	@ApiRoleAuth("STAFF")
	@Get(":id")
	getById(@Param("id", ParseUUIDPipe) id: string) {
		return this.adminUsersService.getById(id);
	}

	@ApiOperation({
		summary: "Activate / suspend / ban a user",
		description:
			"Non-ACTIVE statuses revoke all of the user's sessions. ACTIVE restores a deactivated account. You can only manage users ranked below you.",
	})
	@ApiRoleAuth("ADMIN")
	@Roles(Role.ADMIN)
	@Patch(":id/status")
	updateStatus(
		@CurrentUser() actor: AuthUser,
		@Param("id", ParseUUIDPipe) id: string,
		@Body() dto: UpdateUserStatusDto,
		@Req() req: Request,
	) {
		return this.adminUsersService.updateStatus(actor, id, dto, req);
	}

	@ApiOperation({ summary: "Change a user's role (USER / STAFF / ADMIN)" })
	@ApiRoleAuth("OWNER")
	@Roles(Role.OWNER)
	@Patch(":id/role")
	updateRole(
		@CurrentUser() actor: AuthUser,
		@Param("id", ParseUUIDPipe) id: string,
		@Body() dto: UpdateUserRoleDto,
		@Req() req: Request,
	) {
		return this.adminUsersService.updateRole(actor, id, dto, req);
	}

	@ApiOperation({ summary: "List a user's active sessions" })
	@ApiRoleAuth("STAFF")
	@Get(":id/sessions")
	listSessions(@Param("id", ParseUUIDPipe) id: string) {
		return this.adminUsersService.listSessions(id);
	}

	@ApiOperation({ summary: "Force logout: revoke all of a user's sessions" })
	@ApiRoleAuth("ADMIN")
	@Roles(Role.ADMIN)
	@Delete(":id/sessions")
	@HttpCode(HttpStatus.OK)
	revokeSessions(
		@CurrentUser() actor: AuthUser,
		@Param("id", ParseUUIDPipe) id: string,
		@Req() req: Request,
	) {
		return this.adminUsersService.revokeSessions(actor, id, req);
	}
}
