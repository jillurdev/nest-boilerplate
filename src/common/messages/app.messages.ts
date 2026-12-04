/**
 * Every user-facing message lives here so wording stays consistent
 * and is easy to translate later.
 */
export const AppMessages = {
	auth: {
		registerSuccess: "Registration completed successfully",
		registerVerifyEmail:
			"Registration successful. Please check your email for the 6-digit verification code",
		loginSuccess: "Logged in successfully",
		emailVerifiedLoggedIn: "Email verified. You are now logged in",
		logoutSuccess: "Logged out successfully",
		logoutAllSuccess: "Logged out from all devices",
		tokenRefreshed: "Session refreshed successfully",

		invalidCredentials: "Invalid email or password",
		invalidToken: "Invalid or expired token",
		unauthorized: "Unauthorized access",
		forbidden: "You do not have permission to perform this action",

		alreadyVerified: "Email is already verified",
		accountPendingVerification:
			"Please verify your email address before logging in",

		otpSent:
			"If an account exists for this email, a 6-digit code has been sent",
		otpInvalid: "Invalid or expired code",
		otpTooManyAttempts:
			"Too many incorrect attempts. Please request a new code",
		otpCooldown: "Please wait a moment before requesting another code",

		passwordResetRequested:
			"If an account exists for this email, a password reset code has been sent",
		passwordResetSuccess:
			"Password reset successfully. Please log in with your new password",

		usernameAvailable: "Username is available",
		usernameTaken: "Username is already taken",

		accountSuspended: (reason?: string | null) =>
			`Your account has been suspended.${reason ? ` Reason: ${reason}` : ""}`,
		accountBanned: (reason?: string | null) =>
			`Your account has been banned.${reason ? ` Reason: ${reason}` : ""}`,
		accountDeactivated:
			"Your account has been deactivated. Please contact support to restore it",
	},

	user: {
		notFound: "User not found",
		retrieved: "User retrieved successfully",
		listRetrieved: "Users retrieved successfully",
		created: "User created successfully",
		updated: "Profile updated successfully",
		statusUpdated: "User status updated successfully",
		roleUpdated: "User role updated successfully",

		emailExists: "An account with this email already exists",
		phoneExists: "An account with this phone number already exists",
		usernameExists: "This username is already taken",

		incorrectPassword: "Current password is incorrect",
		passwordSameAsOld: "New password cannot be the same as the current one",
		passwordChanged: "Password changed successfully. Please log in again",

		settingsRetrieved: "Settings retrieved successfully",
		settingsUpdated: "Settings updated successfully",

		emailChangeSent: "A 6-digit code has been sent to your new email address",
		emailChangeSame: "The new email is the same as your current email",
		emailChanged: "Email changed successfully",

		deactivated: "Your account has been deactivated",
		ownerCannotDeactivate: "The owner account cannot be deactivated",

		cannotModifySelf: "You cannot change your own status",
		cannotChangeOwnRole: "You cannot change your own role",
		cannotModifyOwner: "The owner account cannot be modified",
		cannotModifyEqualOrHigher:
			"You can only manage users with a lower role than yours",
		cannotCreateRole: "You can only create users with a lower role than yours",
	},

	session: {
		listRetrieved: "Sessions retrieved successfully",
		revoked: "Session revoked successfully",
		othersRevoked: "Logged out from all other devices",
		notFound: "Session not found",
	},

	notification: {
		listRetrieved: "Notifications retrieved successfully",
		unreadCount: "Unread count retrieved successfully",
		markedRead: "Notification marked as read",
		allMarkedRead: "All notifications marked as read",
		deleted: "Notification deleted",
		notFound: "Notification not found",

		welcomeTitle: "Welcome aboard 🎉",
		welcomeBody: "Your email is verified and your account is ready to use.",
		passwordChangedTitle: "Password changed",
		passwordChangedBody:
			"Your password was changed and all devices were logged out. If this wasn't you, reset your password immediately.",
		emailChangedTitle: "Email changed",
		emailChangedBody: "Your account email address was updated.",
	},

	device: {
		registered: "Device registered for notifications",
		unregistered: "Device removed",
		listRetrieved: "Devices retrieved successfully",
	},

	admin: {
		statsRetrieved: "Statistics retrieved successfully",
		auditRetrieved: "Audit logs retrieved successfully",
		sessionsRetrieved: "User sessions retrieved successfully",
		sessionsRevoked: "All sessions of the user were revoked",
	},

	general: {
		success: "Operation completed successfully",
		notFound: "Resource not found",
		serverError: "Something went wrong on the server. Please try again later",
		invalidInput: "Invalid input provided",
		forbidden: "You do not have permission to perform this action",
		tooManyRequests: "Too many requests. Please try again later",
	},
} as const;
