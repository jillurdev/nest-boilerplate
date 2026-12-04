import { IsEmail, IsString, MaxLength } from "class-validator";

import { NormalizeEmail } from "@/common/decorators";

export class RequestEmailChangeDto {
	@NormalizeEmail()
	@IsEmail()
	newEmail: string;

	/** Current password, to confirm it's really you */
	@IsString()
	@MaxLength(64)
	password: string;
}
