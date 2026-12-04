import * as Joi from "joi";

/**
 * Validates process.env on boot. The app refuses to start when something
 * important is missing, instead of failing later at runtime.
 */
export const envValidationSchema = Joi.object({
	NODE_ENV: Joi.string()
		.valid("development", "production", "test")
		.default("development"),
	PORT: Joi.number().port().default(8080),
	APP_NAME: Joi.string().default("Nest Boilerplate"),
	APP_URL: Joi.string().uri().default("http://localhost:8080"),
	FRONTEND_URL: Joi.string().uri().default("http://localhost:3000"),
	ALLOWED_ORIGINS: Joi.string().default("http://localhost:3000"),
	TRUST_PROXY: Joi.boolean().default(false),

	DATABASE_URL: Joi.string().required(),

	JWT_SECRET: Joi.string().min(32).required(),
	JWT_REFRESH_SECRET: Joi.string().min(32).required(),
	JWT_ACCESS_EXPIRES_IN: Joi.string().default("15m"),
	JWT_REFRESH_EXPIRES_IN: Joi.string().default("30d"),

	COOKIE_SAME_SITE: Joi.string().valid("lax", "strict", "none").default("lax"),
	COOKIE_DOMAIN: Joi.string().allow("").optional(),

	BCRYPT_ROUNDS: Joi.number().integer().min(4).max(15).default(12),
	REQUIRE_EMAIL_VERIFICATION: Joi.boolean().default(true),
	OTP_LENGTH: Joi.number().integer().min(4).max(8).default(6),
	OTP_EXPIRES_MINUTES: Joi.number().integer().min(1).default(10),
	OTP_MAX_ATTEMPTS: Joi.number().integer().min(1).default(5),
	OTP_RESEND_COOLDOWN_SECONDS: Joi.number().integer().min(0).default(60),

	RESEND_API_KEY: Joi.string().allow("").optional(),
	MAIL_FROM: Joi.string().optional(),

	THROTTLE_TTL_SECONDS: Joi.number().integer().min(1).default(60),
	THROTTLE_LIMIT: Joi.number().integer().min(1).default(100),

	OWNER_NAME: Joi.string().allow("").optional(),
	OWNER_EMAIL: Joi.string().allow("").optional(),
	OWNER_PHONE: Joi.string().allow("").optional(),
	OWNER_PASSWORD: Joi.string().allow("").optional(),
});
