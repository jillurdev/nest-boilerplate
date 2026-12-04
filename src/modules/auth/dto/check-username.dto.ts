import { IsString, Matches } from "class-validator";

import { USERNAME_MESSAGE, USERNAME_REGEX } from "@/common/constants";
import { Lowercase } from "@/common/decorators";

export class CheckUsernameDto {
	@Lowercase()
	@IsString()
	@Matches(USERNAME_REGEX, { message: USERNAME_MESSAGE })
	username: string;
}
