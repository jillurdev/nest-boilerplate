import {
	IsBoolean,
	IsEnum,
	IsOptional,
	IsString,
	IsTimeZone,
	Length,
} from "class-validator";

import { ThemeMode } from "@/common/enums";

export class UpdateSettingsDto {
	/** ISO 639-1 language code, e.g. `en`, `bn` */
	@IsOptional()
	@IsString()
	@Length(2, 10)
	language?: string;

	/** IANA time zone, e.g. `Asia/Dhaka` */
	@IsOptional()
	@IsTimeZone()
	timezone?: string;

	@IsOptional()
	@IsEnum(ThemeMode)
	theme?: ThemeMode;

	@IsOptional()
	@IsBoolean()
	emailNotifications?: boolean;

	@IsOptional()
	@IsBoolean()
	pushNotifications?: boolean;

	@IsOptional()
	@IsBoolean()
	marketingEmails?: boolean;
}
