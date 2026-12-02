import { IsString, Matches, MaxLength } from "class-validator";

import { PASSWORD_MESSAGE, PASSWORD_REGEX } from "@/common/constants";

export class ChangePasswordDto {
	@IsString()
	@MaxLength(64)
	currentPassword: string;

	@Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
	newPassword: string;
}
