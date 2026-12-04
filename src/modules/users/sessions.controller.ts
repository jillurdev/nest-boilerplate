import {
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	ParseUUIDPipe,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";

import { CurrentUser } from "@/common/decorators";
import { ApiAuth } from "@/common/swagger";

import { SessionsService } from "./sessions.service";

@ApiTags("Sessions")
@ApiAuth()
@Controller("users/me/sessions")
export class SessionsController {
	constructor(private readonly sessionsService: SessionsService) {}

	@ApiOperation({
		summary: "List my active sessions",
		description: "`isCurrent: true` marks the device making this request.",
	})
	@Get()
	list(
		@CurrentUser("id") userId: string,
		@CurrentUser("sessionId") sessionId: string,
	) {
		return this.sessionsService.list(userId, sessionId);
	}

	@ApiOperation({ summary: "Log out all other devices" })
	@Delete("others")
	@HttpCode(HttpStatus.OK)
	revokeOthers(
		@CurrentUser("id") userId: string,
		@CurrentUser("sessionId") sessionId: string,
	) {
		return this.sessionsService.revokeOthers(userId, sessionId);
	}

	@ApiOperation({ summary: "Log out one device" })
	@Delete(":id")
	@HttpCode(HttpStatus.OK)
	revoke(
		@CurrentUser("id") userId: string,
		@Param("id", ParseUUIDPipe) id: string,
	) {
		return this.sessionsService.revoke(userId, id);
	}
}
