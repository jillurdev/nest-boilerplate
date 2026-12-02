import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { Request } from "express";

import { AuthUser } from "../interfaces/auth-user.interface";

/**
 * @CurrentUser()        -> the whole AuthUser
 * @CurrentUser("id")    -> a single field
 */
export const CurrentUser = createParamDecorator(
	(field: keyof AuthUser | undefined, ctx: ExecutionContext) => {
		const user = ctx.switchToHttp().getRequest<Request>().user as
			| AuthUser
			| undefined;

		if (!user) {
			return null;
		}

		return field ? user[field] : user;
	},
);
