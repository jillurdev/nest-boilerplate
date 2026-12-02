import {
	IsEmail,
	IsOptional,
	IsString,
	Matches,
	MaxLength,
	MinLength,
} from "class-validator";

import {
	PASSWORD_MESSAGE,
	PASSWORD_REGEX,
	PHONE_MESSAGE,
	PHONE_REGEX,
} from "@/common/constants";
import { NormalizeEmail, Trim } from "@/common/decorators";

export class RegisterDto {
	@Trim()
	@IsString()
	@MinLength(2)
	@MaxLength(80)
	fullName: string;

	@NormalizeEmail()
	@IsEmail()
	email: string;

	@IsOptional()
	@Matches(PHONE_REGEX, { message: PHONE_MESSAGE })
	phone?: string;

	@Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
	password: string;
}
