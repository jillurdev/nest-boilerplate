import { Role, UserStatus } from "../enums";

/** The shape of `request.user` after the JWT strategy has validated a request. */
export interface AuthUser {
	id: string;
	email: string;
	fullName: string;
	role: Role;
	status: UserStatus;
	isVerified: boolean;
	avatarUrl: string | null;
}
