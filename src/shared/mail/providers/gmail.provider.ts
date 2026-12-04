import nodemailer, { Transporter } from "nodemailer";

import { MailMessage, MailProvider } from "./mail-provider.interface";

/**
 * Gmail over SMTP (STARTTLS). Needs an App Password (Google account → Security →
 * 2-Step Verification → App passwords). Gmail limits sending to ~500 mails/day,
 * so use Resend (or another service) for real traffic.
 */
export class GmailProvider implements MailProvider {
	readonly name = "gmail";
	private readonly transporter: Transporter;

	constructor(user: string, appPassword: string) {
		this.transporter = nodemailer.createTransport({
			service: "gmail",
			port: 587,
			secure: false,
			requireTLS: true,
			auth: { user, pass: appPassword },
		});
	}

	async send(message: MailMessage): Promise<void> {
		await this.transporter.sendMail({
			from: message.from,
			to: message.to,
			subject: message.subject,
			html: message.html,
			text: message.text,
		});
	}

	async verify(): Promise<void> {
		await this.transporter.verify();
	}
}
