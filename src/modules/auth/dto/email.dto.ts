import { IsEmail } from "class-validator";

import { NormalizeEmail } from "@/common/decorators";

/** Used by "resend OTP" and "forgot password" */
export class EmailDto {
	@NormalizeEmail()
	@IsEmail()
	email: string;
}
