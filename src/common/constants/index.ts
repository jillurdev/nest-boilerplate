export const COOKIE_NAMES = {
	ACCESS_TOKEN: "accessToken",
	REFRESH_TOKEN: "refreshToken",
} as const;

/** At least 8 chars, one lowercase, one uppercase and one number. */
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,64}$/;
export const PASSWORD_MESSAGE =
	"Password must be 8-64 characters and include an uppercase letter, a lowercase letter and a number";

/** E.164-like international phone number, e.g. +8801712345678 */
export const PHONE_REGEX = /^\+?[1-9]\d{6,14}$/;
export const PHONE_MESSAGE =
	"Phone number must be a valid international number, e.g. +8801712345678";

/** 3-20 chars: lowercase letters, numbers and underscores. */
export const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;
export const USERNAME_MESSAGE =
	"Username must be 3-20 characters: lowercase letters, numbers and underscores only";

export * from "./audit-actions";
