import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from "class-validator";

import { Trim } from "../decorators/normalize-email.decorator";

export class PaginationQueryDto {
	/** Page number, starting at 1 */
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	page: number = 1;

	/** Items per page (max 100) */
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(100)
	limit: number = 20;

	/** Free-text search */
	@IsOptional()
	@Trim()
	@IsString()
	search?: string;

	@IsOptional()
	@IsIn(["asc", "desc"])
	sortOrder: "asc" | "desc" = "desc";

	get skip(): number {
		return (this.page - 1) * this.limit;
	}
}
