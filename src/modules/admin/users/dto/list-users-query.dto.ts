import { IsEnum, IsOptional } from "class-validator";

import { PaginationQueryDto } from "@/common/dto/pagination-query.dto";
import { Role, UserStatus } from "@/common/enums";

export class ListUsersQueryDto extends PaginationQueryDto {
	/** Filter by role */
	@IsOptional()
	@IsEnum(Role)
	role?: Role;

	/** Filter by account status */
	@IsOptional()
	@IsEnum(UserStatus)
	status?: UserStatus;
}
