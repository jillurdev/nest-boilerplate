import { configs } from "@/config";

import { GmailProvider } from "./gmail.provider";
import { MailProvider } from "./mail-provider.interface";
import { ResendProvider } from "./resend.provider";

/**
 * Builds the provider selected by MAIL_PROVIDER.
 * Returns `null` when that provider's credentials are missing
 * (allowed in development: emails are printed to the console instead).
 */
export function createMailProvider(): MailProvider | null {
	const { provider, resend, gmail } = configs.mail;

	switch (provider) {
		case "resend":
			return resend.apiKey ? new ResendProvider(resend.apiKey) : null;

		case "gmail":
			return gmail.user && gmail.appPassword
				? new GmailProvider(gmail.user, gmail.appPassword)
				: null;

		default:
			throw new Error(`Unsupported MAIL_PROVIDER "${String(provider)}"`);
	}
}
