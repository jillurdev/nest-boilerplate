import { Prisma, User } from "@prisma/client";

/** Minimal fields attached to `request.user` (see AuthUser). */
export const authUserSelect = {
	id: true,
	email: true,
	fullName: true,
	role: true,
	status: true,
	isVerified: true,
	avatarUrl: true,
} satisfies Prisma.UserSelect;

/** Fields that are safe to return from the API (never passwordHash). */
export const publicUserSelect = {
	...authUserSelect,
	phone: true,
	emailVerifiedAt: true,
	lastLoginAt: true,
	createdAt: true,
	updatedAt: true,
} satisfies Prisma.UserSelect;

/** Same as publicUserSelect but for an already-loaded User row. */
export function toPublicUser(user: User) {
	return {
		id: user.id,
		email: user.email,
		fullName: user.fullName,
		role: user.role,
		status: user.status,
		isVerified: user.isVerified,
		avatarUrl: user.avatarUrl,
		phone: user.phone,
		emailVerifiedAt: user.emailVerifiedAt,
		lastLoginAt: user.lastLoginAt,
		createdAt: user.createdAt,
		updatedAt: user.updatedAt,
	};
}
