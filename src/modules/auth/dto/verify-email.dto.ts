import { IsEmail, IsNumberString, Length } from "class-validator";

import { NormalizeEmail } from "@/common/decorators";
import { configs } from "@/config";

export class VerifyEmailDto {
	@NormalizeEmail()
	@IsEmail()
	email: string;

	@IsNumberString()
	@Length(configs.otp.length, configs.otp.length)
	otp: string;
}
