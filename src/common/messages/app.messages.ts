/**
 * Every user-facing message lives here so wording stays consistent
 * and is easy to translate later.
 */
export const AppMessages = {
	auth: {
		registerSuccess: "Registration completed successfully",
		registerVerifyEmail:
			"Registration successful. Please check your email for the verification code",
		loginSuccess: "Logged in successfully",
		logoutSuccess: "Logged out successfully",
		logoutAllSuccess: "Logged out from all devices",
		tokenRefreshed: "Session refreshed successfully",

		invalidCredentials: "Invalid email or password",
		invalidToken: "Invalid or expired token",
		unauthorized: "Unauthorized access",
		forbidden: "You do not have permission to perform this action",

		emailVerified: "Email verified successfully",
		alreadyVerified: "Email is already verified",
		accountPendingVerification:
			"Please verify your email address before logging in",

		otpSent:
			"If an account exists for this email, a verification code has been sent",
		otpInvalid: "Invalid or expired code",
		otpTooManyAttempts:
			"Too many incorrect attempts. Please request a new code",

		passwordResetRequested:
			"If an account exists for this email, a password reset code has been sent",
		passwordResetSuccess:
			"Password reset successfully. Please log in with your new password",

		accountSuspended: (reason?: string | null) =>
			`Your account has been suspended.${reason ? ` Reason: ${reason}` : ""}`,
		accountBanned: (reason?: string | null) =>
			`Your account has been banned.${reason ? ` Reason: ${reason}` : ""}`,
		accountDeactivated: "Your account has been deactivated",
	},

	user: {
		notFound: "User not found",
		retrieved: "User retrieved successfully",
		listRetrieved: "Users retrieved successfully",
		updated: "Profile updated successfully",
		statusUpdated: "User status updated successfully",

		emailExists: "An account with this email already exists",
		phoneExists: "An account with this phone number already exists",

		incorrectPassword: "Current password is incorrect",
		passwordSameAsOld: "New password cannot be the same as the current one",
		passwordChanged: "Password changed successfully. Please log in again",

		cannotModifySelf: "You cannot change your own status",
		cannotModifyOwner: "The owner account cannot be modified",
		cannotModifyAdmin: "Only the owner can modify an admin account",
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
