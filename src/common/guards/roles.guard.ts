import {
	CanActivate,
	ExecutionContext,
	ForbiddenException,
	Injectable,
	UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Request } from "express";

import { ROLES_KEY } from "../decorators/roles.decorator";
import { Role } from "../enums";
import { AppMessages } from "../messages/app.messages";
import { hasMinRole } from "../utils/role.util";

/**
 * Hierarchical: USER < STAFF < ADMIN < OWNER.
 * `@Roles(Role.STAFF)` means "STAFF or higher".
 */
@Injectable()
export class RolesGuard implements CanActivate {
	constructor(private readonly reflector: Reflector) {}

	canActivate(context: ExecutionContext): boolean {
		const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
			context.getHandler(),
			context.getClass(),
		]);

		if (!requiredRoles?.length) {
			return true;
		}

		const user = context.switchToHttp().getRequest<Request>().user;

		if (!user) {
			throw new UnauthorizedException(AppMessages.auth.unauthorized);
		}

		const allowed = requiredRoles.some(required =>
			hasMinRole(user.role, required),
		);

		if (!allowed) {
			throw new ForbiddenException(AppMessages.general.forbidden);
		}

		return true;
	}
}
