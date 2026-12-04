import { IsNumberString, Length } from "class-validator";

import { configs } from "@/config";

export class ConfirmEmailChangeDto {
	/** The 6-digit code sent to the NEW email address */
	@IsNumberString()
	@Length(configs.otp.length, configs.otp.length)
	otp: string;
}
