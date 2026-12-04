import { Resend } from "resend";

import { MailMessage, MailProvider } from "./mail-provider.interface";

export class ResendProvider implements MailProvider {
	readonly name = "resend";
	private readonly client: Resend;

	constructor(apiKey: string) {
		this.client = new Resend(apiKey);
	}

	async send(message: MailMessage): Promise<void> {
		const { error } = await this.client.emails.send({
			from: message.from,
			to: message.to,
			subject: message.subject,
			html: message.html,
			text: message.text,
		});

		if (error) {
			// Keep Resend's own name/status (e.g. "validation_error 403: domain is not verified")
			const detail = error as { name?: string; statusCode?: number | null };

			throw new Error(
				`Resend rejected the email [${detail.name ?? "unknown"}${
					detail.statusCode ? ` ${detail.statusCode}` : ""
				}] from=${message.from}: ${error.message}`,
			);
		}
	}
}
