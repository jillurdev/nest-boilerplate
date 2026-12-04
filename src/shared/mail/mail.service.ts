import { Injectable, Logger } from "@nestjs/common";
import { Resend } from "resend";

import { configs } from "@/config";
import {
	emailChangeEmail,
	loginCodeEmail,
	passwordChangedEmail,
	passwordResetEmail,
	verificationEmail,
} from "./mail.templates";

interface MailContent {
	subject: string;
	html: string;
	text: string;
}

@Injectable()
export class MailService {
	private readonly logger = new Logger(MailService.name);
	private readonly resend: Resend | null;

	constructor() {
		this.resend = configs.mail.resendApiKey
			? new Resend(configs.mail.resendApiKey)
			: null;

		if (!this.resend) {
			this.logger.warn(
				"RESEND_API_KEY is not set — emails will only be printed to the console",
			);
		}
	}

	sendVerificationEmail(to: string, name: string, code: string) {
		return this.send(to, verificationEmail(name, code));
	}

	sendPasswordResetEmail(to: string, name: string, code: string) {
		return this.send(to, passwordResetEmail(name, code));
	}

	sendLoginCodeEmail(to: string, name: string, code: string) {
		return this.send(to, loginCodeEmail(name, code));
	}

	sendEmailChangeCode(to: string, name: string, code: string) {
		return this.send(to, emailChangeEmail(name, code));
	}

	sendPasswordChangedEmail(to: string, name: string) {
		return this.send(to, passwordChangedEmail(name));
	}

	/** Never throws: a mail outage must not break the request. Returns success. */
	private async send(to: string, content: MailContent): Promise<boolean> {
		if (!this.resend) {
			// Dev convenience only — never print mail bodies (OTPs) in production
			if (!configs.app.isProduction) {
				this.logger.log(`📧 To: ${to} | ${content.subject}\n${content.text}`);
			} else {
				this.logger.error(
					`Cannot send "${content.subject}": mail not configured`,
				);
			}
			return false;
		}

		try {
			const { error } = await this.resend.emails.send({
				from: configs.mail.from,
				to,
				subject: content.subject,
				html: content.html,
				text: content.text,
			});

			if (error) {
				this.logger.error(
					`Resend rejected "${content.subject}": ${error.message}`,
				);
				return false;
			}

			return true;
		} catch (err) {
			this.logger.error(
				`Failed to send "${content.subject}"`,
				err instanceof Error ? err.stack : String(err),
			);
			return false;
		}
	}
}
