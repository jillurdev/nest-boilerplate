import {
	IsEmail,
	IsIn,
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
	USERNAME_MESSAGE,
	USERNAME_REGEX,
} from "@/common/constants";
import { Lowercase, NormalizeEmail, Trim } from "@/common/decorators";
import { Role } from "@/common/enums";

/** OWNER can never be created through the API. */
const CREATABLE_ROLES = [Role.USER, Role.STAFF, Role.ADMIN] as const;

export class CreateUserDto {
	@Trim()
	@IsString()
	@MinLength(2)
	@MaxLength(80)
	fullName: string;

	@NormalizeEmail()
	@IsEmail()
	email: string;

	@IsOptional()
	@Lowercase()
	@Matches(USERNAME_REGEX, { message: USERNAME_MESSAGE })
	username?: string;

	@IsOptional()
	@Matches(PHONE_REGEX, { message: PHONE_MESSAGE })
	phone?: string;

	/** Initial password. The user can change it, or log in with an emailed code. */
	@Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
	password: string;

	@IsIn(CREATABLE_ROLES)
	role: (typeof CREATABLE_ROLES)[number];
}
