import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";

import { UserStatus } from "@/common/enums";

const ASSIGNABLE_STATUSES = [
	UserStatus.ACTIVE,
	UserStatus.SUSPENDED,
	UserStatus.BANNED,
	UserStatus.DEACTIVATED,
] as const;

export class UpdateUserStatusDto {
	@IsIn(ASSIGNABLE_STATUSES)
	status: (typeof ASSIGNABLE_STATUSES)[number];

	/** Shown to the user when they try to log in */
	@IsOptional()
	@IsString()
	@MaxLength(255)
	reason?: string;
}
