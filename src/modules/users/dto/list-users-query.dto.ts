import { IsEnum, IsOptional } from "class-validator";

import { Role, UserStatus } from "@/common/enums";
import { PaginationQueryDto } from "@/common/dto/pagination-query.dto";

export class ListUsersQueryDto extends PaginationQueryDto {
	@IsOptional()
	@IsEnum(Role)
	role?: Role;

	@IsOptional()
	@IsEnum(UserStatus)
	status?: UserStatus;
}
