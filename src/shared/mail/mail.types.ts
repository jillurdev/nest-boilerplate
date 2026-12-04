import { MailIdentity } from "./email-identities";

/** "Where / when / what device" block shown in security-sensitive emails. */
export interface SecurityRequestInfo {
	device?: string;
	platform?: string;
	ipAddress?: string;
	location?: string;
	time?: string;
}

/**
 * Every template and the data it needs. Add a template = add a line here,
 * drop a `.hbs` file in `templates/` and add a method to MailService.
 */
export type TemplateContextMap = {
	"security/verify-email": {
		name: string;
		otp: string;
		expiresMinutes: number;
		requestInfo?: SecurityRequestInfo;
	};
	"security/login-code": {
		name: string;
		otp: string;
		expiresMinutes: number;
		requestInfo?: SecurityRequestInfo;
	};
	"security/reset-password": {
		name: string;
		otp: string;
		expiresMinutes: number;
		requestInfo?: SecurityRequestInfo;
	};
	"security/email-change": {
		name: string;
		otp: string;
		expiresMinutes: number;
		requestInfo?: SecurityRequestInfo;
	};
	"security/security-alert": {
		name: string;
		heading: string;
		message: string;
		requestInfo?: SecurityRequestInfo;
	};
};

export type MailTemplate = keyof TemplateContextMap;

/** One email to send. Also the payload of a queue job. */
export type EmailJobData = {
	[T in MailTemplate]: {
		to: string;
		subject: string;
		template: T;
		context: TemplateContextMap[T];
		/** Which sender address / display name to use (default: DEFAULT) */
		identity?: MailIdentity;
		/**
		 * true  -> the caller waits and gets an error if the email can't be sent
		 *          (use for codes the user cannot continue without)
		 * false -> best effort, never blocks or fails the request (alerts)
		 */
		critical?: boolean;
	};
}[MailTemplate];

export interface MailOptions {
	requestInfo?: SecurityRequestInfo;
	critical?: boolean;
}
