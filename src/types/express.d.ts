import { AuthUser } from "@/common/interfaces/auth-user.interface";

declare global {
	namespace Express {
		// Passport stores the validated user in `req.user` typed as `Express.User`.
		// eslint-disable-next-line @typescript-eslint/no-empty-object-type
		interface User extends AuthUser {}

		interface Request {
			/** Set by requestIdMiddleware */
			id?: string;
		}
	}
}

export {};
