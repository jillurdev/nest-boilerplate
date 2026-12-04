import { Type } from "class-transformer";
import {
	IsDate,
	IsOptional,
	IsString,
	IsUUID,
	MaxLength,
} from "class-validator";

import { PaginationQueryDto } from "@/common/dto/pagination-query.dto";

export class ListAuditLogsQueryDto extends PaginationQueryDto {
	/** Exact or prefix match, e.g. `auth.` or `admin.user.status_changed` */
	@IsOptional()
	@IsString()
	@MaxLength(100)
	action?: string;

	@IsOptional()
	@IsUUID()
	actorId?: string;

	@IsOptional()
	@IsUUID()
	targetId?: string;

	/** Only entries created on/after this date (ISO) */
	@IsOptional()
	@Type(() => Date)
	@IsDate()
	from?: Date;

	/** Only entries created on/before this date (ISO) */
	@IsOptional()
	@Type(() => Date)
	@IsDate()
	to?: Date;
}
