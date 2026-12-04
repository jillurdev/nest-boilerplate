import { applyDecorators } from "@nestjs/common";
import {
	ApiBearerAuth,
	ApiCookieAuth,
	ApiForbiddenResponse,
	ApiUnauthorizedResponse,
} from "@nestjs/swagger";

import { COOKIE_NAMES } from "../constants";

/** Route needs a logged-in user (Bearer token or accessToken cookie). */
export const ApiAuth = () =>
	applyDecorators(
		ApiBearerAuth(),
		ApiCookieAuth(COOKIE_NAMES.ACCESS_TOKEN),
		ApiUnauthorizedResponse({ description: "Missing or invalid access token" }),
	);

/** Route needs a logged-in user with a specific minimum role. */
export const ApiRoleAuth = (minRole: string) =>
	applyDecorators(
		ApiAuth(),
		ApiForbiddenResponse({ description: `Requires ${minRole} role or higher` }),
	);
