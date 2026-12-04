import { Type } from "class-transformer";
import {
	IsEnum,
	IsOptional,
	IsString,
	IsUrl,
	Matches,
	MaxDate,
	MaxLength,
	MinLength,
} from "class-validator";

import {
	PHONE_MESSAGE,
	PHONE_REGEX,
	USERNAME_MESSAGE,
	USERNAME_REGEX,
} from "@/common/constants";
import { Lowercase, Trim } from "@/common/decorators";
import { Gender } from "@/common/enums";

/** Every field is optional: send only what changed. Send `null` to clear an optional field. */
export class UpdateProfileDto {
	// ─── Account ──────────────────────────────────────────────────
	@IsOptional()
	@Trim()
	@IsString()
	@MinLength(2)
	@MaxLength(80)
	fullName?: string;

	@IsOptional()
	@Lowercase()
	@Matches(USERNAME_REGEX, { message: USERNAME_MESSAGE })
	username?: string | null;

	@IsOptional()
	@Matches(PHONE_REGEX, { message: PHONE_MESSAGE })
	phone?: string | null;

	@IsOptional()
	@IsUrl({ require_tld: false })
	@MaxLength(2048)
	avatarUrl?: string | null;

	// ─── Profile ──────────────────────────────────────────────────
	@IsOptional()
	@Trim()
	@IsString()
	@MaxLength(500)
	bio?: string | null;

	/** ISO date, e.g. 1998-04-21 */
	@IsOptional()
	@Type(() => Date)
	@MaxDate(() => new Date(), {
		message: "Date of birth cannot be in the future",
	})
	dateOfBirth?: Date | null;

	@IsOptional()
	@IsEnum(Gender)
	gender?: Gender | null;

	@IsOptional()
	@Trim()
	@IsString()
	@MaxLength(80)
	country?: string | null;

	@IsOptional()
	@Trim()
	@IsString()
	@MaxLength(80)
	city?: string | null;

	@IsOptional()
	@Trim()
	@IsString()
	@MaxLength(255)
	address?: string | null;

	@IsOptional()
	@IsUrl({ require_tld: false })
	@MaxLength(2048)
	website?: string | null;
}
