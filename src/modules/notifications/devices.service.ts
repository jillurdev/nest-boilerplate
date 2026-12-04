import { Injectable } from "@nestjs/common";

import { respond } from "@/common/helpers";
import { AppMessages } from "@/common/messages/app.messages";
import { PrismaService } from "@/database/prisma/prisma.service";

import { RegisterDeviceDto } from "./dto/register-device.dto";

/** Stores push tokens. Sending pushes is project specific (Firebase, OneSignal ...). */
@Injectable()
export class DevicesService {
	constructor(private readonly prisma: PrismaService) {}

	/** Idempotent. A token that moves to another account is re-assigned. */
	async register(userId: string, dto: RegisterDeviceDto) {
		const device = await this.prisma.deviceToken.upsert({
			where: { token: dto.token },
			create: {
				userId,
				token: dto.token,
				platform: dto.platform,
				deviceId: dto.deviceId,
			},
			update: {
				userId,
				platform: dto.platform,
				deviceId: dto.deviceId,
				lastUsedAt: new Date(),
			},
			select: { id: true, platform: true, deviceId: true, createdAt: true },
		});

		return respond(device, AppMessages.device.registered);
	}

	async unregister(userId: string, token: string) {
		await this.prisma.deviceToken.deleteMany({ where: { userId, token } });

		return respond(null, AppMessages.device.unregistered);
	}

	async list(userId: string) {
		const devices = await this.prisma.deviceToken.findMany({
			where: { userId },
			orderBy: { lastUsedAt: "desc" },
			select: {
				id: true,
				platform: true,
				deviceId: true,
				createdAt: true,
				lastUsedAt: true,
			},
		});

		return respond(devices, AppMessages.device.listRetrieved);
	}
}
