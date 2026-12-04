import {
	ForbiddenException,
	Injectable,
	UnauthorizedException,
} from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { Request } from "express";
import { ExtractJwt, Strategy } from "passport-jwt";

import { COOKIE_NAMES } from "@/common/constants";
import { UserStatus } from "@/common/enums";
import { AuthUser } from "@/common/interfaces/auth-user.interface";
import { JwtPayload } from "@/common/interfaces/jwt-payload.interface";
import { AppMessages } from "@/common/messages/app.messages";
import { configs } from "@/config";
import { PrismaService } from "@/database/prisma/prisma.service";
import { authUserSelect } from "@/database/selects/user.select";

/** Reads the access token from the httpOnly cookie or the Authorization header. */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
	constructor(private readonly prisma: PrismaService) {
		super({
			jwtFromRequest: ExtractJwt.fromExtractors([
				(req: Request) => req?.cookies?.[COOKIE_NAMES.ACCESS_TOKEN] ?? null,
				ExtractJwt.fromAuthHeaderAsBearerToken(),
			]),
			ignoreExpiration: false,
			secretOrKey: configs.jwt.secret,
		});
	}

	/** Runs on every authenticated request — the DB is the source of truth for status/role. */
	async validate(payload: JwtPayload): Promise<AuthUser> {
		const user = await this.prisma.user.findUnique({
			where: { id: payload.sub },
			select: authUserSelect,
		});

		if (!user) {
			throw new UnauthorizedException(AppMessages.auth.unauthorized);
		}

		switch (user.status) {
			case UserStatus.ACTIVE:
				return { ...user, sessionId: payload.sid };
			case UserStatus.PENDING_VERIFICATION:
				throw new ForbiddenException(
					AppMessages.auth.accountPendingVerification,
				);
			case UserStatus.SUSPENDED:
				throw new ForbiddenException(AppMessages.auth.accountSuspended());
			case UserStatus.BANNED:
				throw new ForbiddenException(AppMessages.auth.accountBanned());
			default:
				throw new ForbiddenException(AppMessages.auth.accountDeactivated);
		}
	}
}
