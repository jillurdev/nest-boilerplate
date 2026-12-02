import * as bcrypt from "bcryptjs";
import { createHash, createHmac, timingSafeEqual } from "crypto";

import { configs } from "@/config";

export const hashPassword = (plain: string) =>
	bcrypt.hash(plain, configs.auth.bcryptRounds);

export const comparePassword = (plain: string, hash: string) =>
	bcrypt.compare(plain, hash);

/** Fast one-way hash — fine for high-entropy values such as refresh tokens. */
export const sha256 = (value: string) =>
	createHash("sha256").update(value).digest("hex");

/** Keyed hash — used for short, low-entropy values such as OTP codes. */
export const hmacSha256 = (value: string, secret: string) =>
	createHmac("sha256", secret).update(value).digest("hex");

/** Constant-time string comparison. */
export function safeEqual(a: string, b: string): boolean {
	const bufA = Buffer.from(a);
	const bufB = Buffer.from(b);

	return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}
