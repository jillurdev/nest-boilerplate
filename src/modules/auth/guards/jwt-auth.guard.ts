import {
	ExecutionContext,
	Injectable,
	UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { AuthGuard } from "@nestjs/passport";

import { IS_PUBLIC_KEY } from "@/common/decorators";
import { AppMessages } from "@/common/messages/app.messages";

/** Registered globally: every route needs a valid JWT unless it is @Public(). */
@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {
	constructor(private readonly reflector: Reflector) {
		super();
	}

	canActivate(context: ExecutionContext) {
		const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
			context.getHandler(),
			context.getClass(),
		]);

		if (isPublic) {
			return true;
		}

		return super.canActivate(context);
	}

	handleRequest<TUser = any>(err: unknown, user: TUser): TUser {
		if (err instanceof Error) throw err;

		if (!user) {
			throw new UnauthorizedException(AppMessages.auth.unauthorized);
		}

		return user;
	}
}
