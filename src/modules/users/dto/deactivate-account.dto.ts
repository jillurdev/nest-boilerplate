import { IsString, MaxLength } from "class-validator";

export class DeactivateAccountDto {
	/** Current password, to confirm */
	@IsString()
	@MaxLength(64)
	password: string;
}
