import {
	IsOptional,
	IsString,
	IsUrl,
	Matches,
	MaxLength,
	MinLength,
} from "class-validator";

import { PHONE_MESSAGE, PHONE_REGEX } from "@/common/constants";
import { Trim } from "@/common/decorators";

export class UpdateProfileDto {
	@IsOptional()
	@Trim()
	@IsString()
	@MinLength(2)
	@MaxLength(80)
	fullName?: string;

	@IsOptional()
	@Matches(PHONE_REGEX, { message: PHONE_MESSAGE })
	phone?: string;

	@IsOptional()
	@IsUrl({ require_tld: false })
	@MaxLength(2048)
	avatarUrl?: string;
}
