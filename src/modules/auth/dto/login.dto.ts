import { IsEmail, IsOptional, IsString, MaxLength } from "class-validator";

import { NormalizeEmail } from "@/common/decorators";

export class LoginDto {
	@NormalizeEmail()
	@IsEmail()
	email: string;

	@IsString()
	@MaxLength(64)
	password: string;

	/** Optional client device identifier (useful for mobile apps) */
	@IsOptional()
	@IsString()
	@MaxLength(255)
	deviceId?: string;
}
