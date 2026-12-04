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
		resendApiKey: e.RESEND_API_KEY || "",
		from: e.MAIL_FROM || "Nest Boilerplate <noreply@yourdomain.com>",
	},

	// ─── Rate limiting ───────────────────────
	throttle: {
		ttlMs: Number(e.THROTTLE_TTL_SECONDS || 60) * 1000,
		limit: Number(e.THROTTLE_LIMIT || 100),
	},
} as const;
