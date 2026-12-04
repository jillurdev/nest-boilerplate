export interface MailMessage {
	from: string;
	to: string;
	subject: string;
	html: string;
	text: string;
}

/**
 * A mail provider only knows how to deliver one message.
 * To add another provider (SES, Mailgun, SMTP ...): implement this interface
 * and register it in `create-mail-provider.ts`.
 */
export interface MailProvider {
	/** Shown in logs */
	readonly name: string;

	/** Must throw when the provider rejects the message. */
	send(message: MailMessage): Promise<void>;

	/** Optional startup check of the credentials. Must throw when they are wrong. */
	verify?(): Promise<void>;
}
