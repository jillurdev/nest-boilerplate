import { IsEmail, IsNumberString, Length, Matches } from "class-validator";

import { PASSWORD_MESSAGE, PASSWORD_REGEX } from "@/common/constants";
import { NormalizeEmail } from "@/common/decorators";
import { configs } from "@/config";

export class ResetPasswordDto {
	@NormalizeEmail()
	@IsEmail()
	email: string;

	@IsNumberString()
	@Length(configs.otp.length, configs.otp.length)
	otp: string;

	@Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
	newPassword: string;
}
