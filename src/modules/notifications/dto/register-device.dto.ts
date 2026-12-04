import {
	IsEnum,
	IsOptional,
	IsString,
	Length,
	MaxLength,
} from "class-validator";

import { DevicePlatform } from "@/common/enums";

export class RegisterDeviceDto {
	/** FCM / APNs token */
	@IsString()
	@Length(10, 4096)
	token: string;

	@IsEnum(DevicePlatform)
	platform: DevicePlatform;

	@IsOptional()
	@IsString()
	@MaxLength(255)
	deviceId?: string;
}

export class UnregisterDeviceDto {
	@IsString()
	@Length(10, 4096)
	token: string;
}
