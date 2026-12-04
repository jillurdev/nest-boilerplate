import { Role } from "../enums";

/** Higher number = more powerful. */
export const ROLE_RANK: Record<Role, number> = {
	[Role.USER]: 0,
	[Role.STAFF]: 1,
	[Role.ADMIN]: 2,
	[Role.OWNER]: 3,
};

export const hasMinRole = (role: Role, min: Role) =>
	ROLE_RANK[role] >= ROLE_RANK[min];
