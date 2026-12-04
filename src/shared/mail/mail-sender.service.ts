import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import * as fs from "fs/promises";
import handlebars from "handlebars";
import * as path from "path";

import { htmlToText } from "@/common/utils/html.util";
import { configs } from "@/config";

import { resolveIdentity } from "./email-identities";
import { EmailJobData } from "./mail.types";
import { createMailProvider } from "./providers/create-mail-provider";

type Template = ReturnType<typeof handlebars.compile>;

/** Inbox preview line. For code emails it carries the code so it is readable without opening. */
function buildPreheader(job: EmailJobData): string | undefined {
	switch (job.template) {
		case "security/verify-email":
		case "security/login-code":
		case "security/reset-password":
		case "security/email-change":
			return `Your code is ${job.context.otp}. It expires in ${job.context.expiresMinutes} minutes.`;
		default:
			return undefined;
	}
}

/**
 * The low-level sender: renders a Handlebars template inside the shared layout
 * and delivers it through the provider selected by MAIL_PROVIDER.
 * `send()` THROWS when delivery fails — callers (MailService / the queue worker) decide
 * what that means. Use MailService in application code, not this class.
 */
@Injectable()
export class MailSenderService implements OnModuleInit {
	private readonly logger = new Logger(MailSenderService.name);
	private readonly provider = createMailProvider();
	private readonly templateCache = new Map<string, Template>();
	private layout?: Template;

	async onModuleInit() {
		if (!this.provider) {
			this.logger.warn(
				`MAIL_PROVIDER=${configs.mail.provider} has no credentials — emails will only be printed to the console`,
			);
			return;
		}

		// Don't crash the app on a bad key; just make the problem obvious at boot
		try {
			await this.provider.verify?.();
			this.logger.log(`Mail provider ready: ${this.provider.name}`);
		} catch (error) {
			this.logger.error(
				`Mail provider "${this.provider.name}" credentials look wrong: ${error instanceof Error ? error.message : String(error)}`,
			);
		}
	}

	async send(job: EmailJobData): Promise<void> {
		const { subject, to } = job;
		const { brandColor, logoUrl, supportEmail } = configs.mail;
		const companyName = configs.app.name;
		const year = new Date().getFullYear();

		const body = (await this.getTemplate(job.template))({
			...job.context,
			brandColor,
		});

		const html = (await this.getLayout())({
			companyName,
			logoUrl: logoUrl || undefined,
			brandColor,
			supportEmail,
			year,
			body,
			preheader: buildPreheader(job),
		});

		// text/plain alternative (body only, without the hidden preheader)
		const text = [
			companyName,
			"",
			htmlToText(body),
			"",
			`Need help? ${supportEmail}`,
			`© ${year} ${companyName}. All rights reserved.`,
		].join("\n");

		if (!this.provider) {
			if (configs.app.isProduction) {
				throw new Error("Mail provider is not configured");
			}

			// Dev convenience only — never print mail bodies (codes) in production
			this.logger.log(`📧 To: ${to} | ${subject}\n${text}`);
			return;
		}

		const sender = resolveIdentity(job.identity);

		await this.provider.send({
			from: `"${sender.name}" <${sender.email}>`,
			to,
			subject,
			html,
			text,
		});

		this.logger.log(`Email sent -> ${to} | subject: "${subject}"`);
	}

	// ─── Templates ────────────────────────────────────────────────

	private async getTemplate(name: string): Promise<Template> {
		const cached = this.templateCache.get(name);
		if (cached) return cached;

		const compiled = handlebars.compile(await this.readTemplate(`${name}.hbs`));
		this.templateCache.set(name, compiled);

		return compiled;
	}

	private async getLayout(): Promise<Template> {
		this.layout ??= handlebars.compile(
			await this.readTemplate(path.join("layouts", "default.hbs")),
		);

		return this.layout;
	}

	private async readTemplate(relativePath: string): Promise<string> {
		try {
			return await fs.readFile(
				path.join(__dirname, "templates", relativePath),
				"utf-8",
			);
		} catch {
			throw new Error(`Mail template not found: ${relativePath}`);
		}
	}
}
