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
	username: true,
	phone: true,
	emailVerifiedAt: true,
	lastLoginAt: true,
	createdAt: true,
	updatedAt: true,
} satisfies Prisma.UserSelect;

export const profileSelect = {
	bio: true,
	dateOfBirth: true,
	gender: true,
	country: true,
	city: true,
	address: true,
	website: true,
} satisfies Prisma.ProfileSelect;

export const settingsSelect = {
	language: true,
	timezone: true,
	theme: true,
	emailNotifications: true,
	pushNotifications: true,
	marketingEmails: true,
} satisfies Prisma.UserSettingsSelect;

/** What `GET /users/me` returns: the user + profile + settings. */
export const meUserSelect = {
	...publicUserSelect,
	profile: { select: profileSelect },
	settings: { select: settingsSelect },
} satisfies Prisma.UserSelect;

/** Extra fields only staff / admins should see. */
export const adminUserSelect = {
	...publicUserSelect,
	statusReason: true,
	lastIpAddress: true,
	deletedAt: true,
	profile: { select: profileSelect },
} satisfies Prisma.UserSelect;

/** Same as publicUserSelect but for an already-loaded User row. */
export function toPublicUser(user: User) {
	return {
		id: user.id,
		email: user.email,
		username: user.username,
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
