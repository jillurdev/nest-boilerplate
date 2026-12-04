import {
	IsEmail,
	IsNumberString,
	IsOptional,
	IsString,
	Length,
	MaxLength,
} from "class-validator";

import { NormalizeEmail } from "@/common/decorators";
import { configs } from "@/config";

/** Email + 6-digit code. Used by `verify-email` and `login/verify-code`. */
export class VerifyOtpDto {
	@NormalizeEmail()
	@IsEmail()
	email: string;

	/** The 6-digit code from the email */
	@IsNumberString()
	@Length(configs.otp.length, configs.otp.length)
	otp: string;

	/** Optional client device identifier (useful for mobile apps) */
	@IsOptional()
	@IsString()
	@MaxLength(255)
	deviceId?: string;
}
