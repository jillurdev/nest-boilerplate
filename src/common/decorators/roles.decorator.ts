import { SetMetadata } from "@nestjs/common";

import { Role } from "../enums";

export const ROLES_KEY = "roles";

/**
 * Minimum role required. Roles are hierarchical (USER < STAFF < ADMIN < OWNER),
 * so `@Roles(Role.STAFF)` lets STAFF, ADMIN and OWNER in.
 * A method-level @Roles overrides the controller-level one.
 */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
