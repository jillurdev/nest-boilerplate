import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

import { seedOwner } from "./owner.seed";

async function main() {
	const prisma = new PrismaClient({
		adapter: new PrismaPg({ connectionString: process.env["DATABASE_URL"] }),
	});

	try {
		console.log("🌱 Seeding database...");

		await seedOwner(prisma);

		console.log("✅ Seeding finished");
	} finally {
		await prisma.$disconnect();
	}
}

main().catch(error => {
	console.error("❌ Seeding failed", error);
	process.exit(1);
});
