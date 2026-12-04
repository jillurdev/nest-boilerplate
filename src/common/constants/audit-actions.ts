/** Every audit log `action` string lives here so they stay consistent. */
export const AUDIT_ACTIONS = {
	// auth
	REGISTER: "auth.register",
	EMAIL_VERIFIED: "auth.email_verified",
	LOGIN: "auth.login",
	LOGIN_WITH_CODE: "auth.login_with_code",
	LOGOUT_ALL: "auth.logout_all",
	PASSWORD_RESET: "auth.password_reset",

	// user (self service)
	PASSWORD_CHANGED: "user.password_changed",
	EMAIL_CHANGED: "user.email_changed",
	ACCOUNT_DEACTIVATED: "user.account_deactivated",
	SESSION_REVOKED: "user.session_revoked",

	// admin
	ADMIN_USER_CREATED: "admin.user.created",
	ADMIN_USER_STATUS_CHANGED: "admin.user.status_changed",
	ADMIN_USER_ROLE_CHANGED: "admin.user.role_changed",
	ADMIN_USER_SESSIONS_REVOKED: "admin.user.sessions_revoked",
} as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS];
