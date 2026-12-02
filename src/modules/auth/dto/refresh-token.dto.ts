import { IsOptional, IsString } from "class-validator";

export class RefreshTokenDto {
	/** Mobile / non-browser clients can send the refresh token here instead of the cookie */
	@IsOptional()
	@IsString()
	refreshToken?: string;
}
