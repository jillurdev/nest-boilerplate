import { BadRequestException, Injectable } from "@nestjs/common";
import { randomInt } from "crypto";

import { OtpType } from "@/common/enums";
import { AppMessages } from "@/common/messages/app.messages";
import { hmacSha256, safeEqual } from "@/common/utils/hash.util";
import { configs } from "@/config";
import { PrismaService } from "@/database/prisma/prisma.service";

/**
 * One-time 6-digit codes (email verification, login, password reset, email change).
 * - Only a keyed hash is stored.
 * - One active code per (user, type); issuing a new one replaces the old one.
 * - A code can be tried a limited number of times and expires after OTP_EXPIRES_MINUTES.
 */
@Injectable()
export class OtpService {
	constructor(private readonly prisma: PrismaService) {}

	private hash(userId: string, type: OtpType, code: string) {
		return hmacSha256(`${userId}:${type}:${code}`, configs.jwt.secret);
	}

	/**
	 * Creates (or replaces) the active code and returns it.
	 * Returns `null` when a code was issued less than OTP_RESEND_COOLDOWN_SECONDS
	 * ago — the caller must then NOT send another email (anti mail-spam).
	 */
	async issue(
		userId: string,
		type: OtpType,
		target?: string,
	): Promise<string | null> {
		const { length, expiresMinutes, resendCooldownSeconds } = configs.otp;
		const where = { userId_type: { userId, type } };

		const existing = await this.prisma.otp.findUnique({ where });

		if (
			existing &&
			existing.expiresAt > new Date() &&
			Date.now() - existing.createdAt.getTime() < resendCooldownSeconds * 1000
		) {
			return null;
		}

		const code = randomInt(10 ** (length - 1), 10 ** length).toString();
		const data = {
			codeHash: this.hash(userId, type, code),
			target: target ?? null,
			attempts: 0,
			expiresAt: new Date(Date.now() + expiresMinutes * 60 * 1000),
			createdAt: new Date(),
		};

		await this.prisma.otp.upsert({
			where,
			create: { userId, type, ...data },
			update: data,
		});

		return code;
	}

	/**
	 * Throws BadRequestException unless the code is valid. A valid code is
	 * consumed. Returns the `target` stored with the code (if any).
	 */
	async verify(
		userId: string,
		type: OtpType,
		code: string,
	): Promise<{ target: string | null }> {
		const where = { userId_type: { userId, type } };
		const otp = await this.prisma.otp.findUnique({ where });

		if (!otp || otp.expiresAt < new Date()) {
			if (otp) await this.prisma.otp.delete({ where });
			throw new BadRequestException(AppMessages.auth.otpInvalid);
		}

		if (otp.attempts >= configs.otp.maxAttempts) {
			await this.prisma.otp.delete({ where });
			throw new BadRequestException(AppMessages.auth.otpTooManyAttempts);
		}

		if (!safeEqual(this.hash(userId, type, code), otp.codeHash)) {
			await this.prisma.otp.update({
				where,
				data: { attempts: { increment: 1 } },
			});
			throw new BadRequestException(AppMessages.auth.otpInvalid);
		}

		await this.prisma.otp.delete({ where });

		return { target: otp.target };
	}
}
