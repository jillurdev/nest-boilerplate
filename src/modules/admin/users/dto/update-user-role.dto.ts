import { IsIn } from "class-validator";

import { Role } from "@/common/enums";

/** OWNER can never be assigned through the API. */
const ASSIGNABLE_ROLES = [Role.USER, Role.STAFF, Role.ADMIN] as const;

export class UpdateUserRoleDto {
	@IsIn(ASSIGNABLE_ROLES)
	role: (typeof ASSIGNABLE_ROLES)[number];
}
