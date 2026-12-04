import * as bcrypt from "bcryptjs";
import { PrismaClient, Role, UserStatus } from "@prisma/client";

/**
 * Creates the first OWNER account from the OWNER_* env variables.
 * Safe to run many times: an existing account is never overwritten
 * (its password is left untouched).
 */
export async function seedOwner(prisma: PrismaClient) {
	const email = process.env["OWNER_EMAIL"]?.trim().toLowerCase();
	const password = process.env["OWNER_PASSWORD"];

	if (!email || !password) {
		console.warn(
			"⚠️  OWNER_EMAIL / OWNER_PASSWORD not set — skipping owner seed",
		);
		return;
	}

	const rounds = Number(process.env["BCRYPT_ROUNDS"] || 12);

	const owner = await prisma.user.upsert({
		where: { email },
		create: {
			email,
			fullName: process.env["OWNER_NAME"]?.trim() || "Owner",
			phone: process.env["OWNER_PHONE"]?.trim() || null,
			passwordHash: await bcrypt.hash(password, rounds),
			role: Role.OWNER,
			status: UserStatus.ACTIVE,
			isVerified: true,
			emailVerifiedAt: new Date(),
			profile: { create: {} },
			settings: { create: {} },
		},
		update: {
			role: Role.OWNER,
			status: UserStatus.ACTIVE,
		},
	});

	console.log(`👑 Owner ready: ${owner.email}`);
}
