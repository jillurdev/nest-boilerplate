import { Transform } from "class-transformer";
import { IsBoolean, IsEnum, IsOptional } from "class-validator";

import { PaginationQueryDto } from "@/common/dto/pagination-query.dto";
import { NotificationType } from "@/common/enums";

export class ListNotificationsQueryDto extends PaginationQueryDto {
	/** Only unread notifications */
	@IsOptional()
	@Transform(({ obj, key }) => obj[key] === true || obj[key] === "true")
	@IsBoolean()
	unreadOnly?: boolean;

	@IsOptional()
	@IsEnum(NotificationType)
	type?: NotificationType;
}
