import * as dotenv from "dotenv";

import { durationToSeconds } from "../common/utils/duration.util";

dotenv.config();

const e = process.env;

const toBool = (value: string | undefined, fallback: boolean) =>
	value === undefined || value === ""
		? fallback
		: value.toLowerCase() === "true";

const sameSite = (e.COOKIE_SAME_SITE || "lax").toLowerCase() as
	| "lax"
	| "strict"
	| "none";

const isProduction = e.NODE_ENV === "production";

const mailProvider = (e.MAIL_PROVIDER || "resend").toLowerCase() as
	| "resend"
	| "gmail";

/** "Display Name <address@domain>" or a bare address -> { name, email } */
function parseFrom(value: string, fallbackName: string) {
	const match = /^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/.exec(value);

	return match
		? { name: match[1].trim() || fallbackName, email: match[2].trim() }
		: { name: fallbackName, email: value.trim() };
}

const appName = e.APP_NAME || "Nest Boilerplate";

// Gmail can only send as the authenticated account, so it is the default sender there
const mailFrom = parseFrom(
	e.MAIL_FROM ||
		(mailProvider === "gmail" && e.MAIL_USER
			? e.MAIL_USER
			: "noreply@yourdomain.com"),
	appName,
);

export const configs = {
	// ─── App ─────────────────────────────────
	app: {
		name: e.APP_NAME || "Nest Boilerplate",
		env: e.NODE_ENV || "development",
		port: Number(e.PORT || 8080),
		url: e.APP_URL || "http://localhost:8080",
		frontendUrl: e.FRONTEND_URL || "http://localhost:3000",
		globalPrefix: "api/v1",
		allowedOrigins: (e.ALLOWED_ORIGINS || "http://localhost:3000")
			.split(",")
			.map(origin => origin.trim())
			.filter(Boolean),
		trustProxy: toBool(e.TRUST_PROXY, false),
		isProduction,
		isDevelopment: !isProduction && e.NODE_ENV !== "test",
	},

	// ─── Database ────────────────────────────
	database: {
		url: e.DATABASE_URL || "",
	},

	// ─── JWT ─────────────────────────────────
	jwt: {
		secret: e.JWT_SECRET || "",
		refreshSecret: e.JWT_REFRESH_SECRET || "",
		accessExpiresInSec: durationToSeconds(e.JWT_ACCESS_EXPIRES_IN || "15m"),
		refreshExpiresInSec: durationToSeconds(e.JWT_REFRESH_EXPIRES_IN || "30d"),
	},

	// ─── Cookies ─────────────────────────────
	cookies: {
		sameSite,
		secure: isProduction || sameSite === "none",
		domain: e.COOKIE_DOMAIN || undefined,
	},

	// ─── Auth ────────────────────────────────
	auth: {
		bcryptRounds: Number(e.BCRYPT_ROUNDS || 12),
		requireEmailVerification: toBool(e.REQUIRE_EMAIL_VERIFICATION, true),
	},

	// ─── OTP ─────────────────────────────────
	otp: {
		length: Number(e.OTP_LENGTH || 6),
		expiresMinutes: Number(e.OTP_EXPIRES_MINUTES || 10),
		maxAttempts: Number(e.OTP_MAX_ATTEMPTS || 5),
		resendCooldownSeconds: Number(e.OTP_RESEND_COOLDOWN_SECONDS || 60),
	},

	// ─── Mail (Resend) ───────────────────────
	mail: {
		/** Which provider actually sends emails: "resend" | "gmail" */
		provider: mailProvider,
		/** Default sender, parsed from MAIL_FROM ("Name <address>") */
		fromName: mailFrom.name,
		fromEmail: mailFrom.email,
		supportEmail: e.MAIL_SUPPORT_EMAIL || mailFrom.email,
		/** Absolute https URL of your logo for the email header (optional) */
		logoUrl: e.MAIL_LOGO_URL || "",
		brandColor: e.MAIL_BRAND_COLOR || "#16a34a",
		/** true: send through a BullMQ queue (needs Redis) with retries */
		queueEnabled: toBool(e.MAIL_QUEUE_ENABLED, false),
		resend: {
			apiKey: e.RESEND_API_KEY || "",
		},
		gmail: {
			user: e.MAIL_USER || "",
			// Google shows App Passwords as "abcd efgh ijkl mnop": spaces are ignored
			appPassword: (e.MAIL_PASSWORD || "").replace(/\s+/g, ""),
		},
	},

	redis: {
		url: e.REDIS_URL || "",
	},

	// ─── Rate limiting ───────────────────────
	throttle: {
		ttlMs: Number(e.THROTTLE_TTL_SECONDS || 60) * 1000,
		limit: Number(e.THROTTLE_LIMIT || 100),
	},
} as const;
