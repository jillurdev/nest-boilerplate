import {
	Injectable,
	InternalServerErrorException,
	Logger,
	Optional,
} from "@nestjs/common";

import { configs } from "@/config";

import { MailSenderService } from "./mail-sender.service";
import { EmailJobData, MailOptions, SecurityRequestInfo } from "./mail.types";
import { EmailQueueService } from "./queue/email-queue.service";

const SEND_FAILED = "We were unable to send the email. Please try again later.";

/**
 * The only mail API the rest of the app uses.
 *
 * Delivery is automatic:
 *   MAIL_QUEUE_ENABLED=true  -> BullMQ queue (Redis), retries, worker sends
 *   MAIL_QUEUE_ENABLED=false -> sent directly through the MAIL_PROVIDER
 *
 * `critical: true`  -> awaits delivery and throws 500 if it fails (codes the user can't continue without)
 * `critical: false` -> best effort in the background, never throws (alerts)
 */
@Injectable()
export class MailService {
	private readonly logger = new Logger(MailService.name);

	constructor(
		private readonly sender: MailSenderService,
		@Optional() private readonly queue?: EmailQueueService,
	) {}

	sendVerificationEmail(
		to: string,
		name: string,
		otp: string,
		options: MailOptions = {},
	) {
		return this.dispatch({
			to,
			subject: `Verify your email — code ${otp}`,
			template: "security/verify-email",
			context: {
				name,
				otp,
				expiresMinutes: configs.otp.expiresMinutes,
				requestInfo: options.requestInfo,
			},
			identity: "SECURITY",
			critical: options.critical,
		});
	}

	sendLoginCodeEmail(
		to: string,
		name: string,
		otp: string,
		options: MailOptions = {},
	) {
		return this.dispatch({
			to,
			subject: `Your login code — ${otp}`,
			template: "security/login-code",
			context: {
				name,
				otp,
				expiresMinutes: configs.otp.expiresMinutes,
				requestInfo: options.requestInfo,
			},
			identity: "SECURITY",
			critical: options.critical,
		});
	}

	sendPasswordResetEmail(
		to: string,
		name: string,
		otp: string,
		options: MailOptions = {},
	) {
		return this.dispatch({
			to,
			subject: `Reset your password — code ${otp}`,
			template: "security/reset-password",
			context: {
				name,
				otp,
				expiresMinutes: configs.otp.expiresMinutes,
				requestInfo: options.requestInfo,
			},
			identity: "SECURITY",
			critical: options.critical,
		});
	}

	sendEmailChangeCode(
		to: string,
		name: string,
		otp: string,
		options: MailOptions = {},
	) {
		return this.dispatch({
			to,
			subject: `Confirm your new email — code ${otp}`,
			template: "security/email-change",
			context: {
				name,
				otp,
				expiresMinutes: configs.otp.expiresMinutes,
				requestInfo: options.requestInfo,
			},
			identity: "SECURITY",
			critical: options.critical,
		});
	}

	/** Generic "something happened to your account" alert. Best effort. */
	sendSecurityAlert(
		to: string,
		name: string,
		alert: {
			heading: string;
			message: string;
			subject?: string;
			requestInfo?: SecurityRequestInfo;
		},
	) {
		return this.dispatch({
			to,
			subject: alert.subject ?? alert.heading,
			template: "security/security-alert",
			context: {
				name,
				heading: alert.heading,
				message: alert.message,
				requestInfo: alert.requestInfo,
			},
			identity: "SECURITY",
			critical: false,
		});
	}

	sendPasswordChangedEmail(
		to: string,
		name: string,
		requestInfo?: SecurityRequestInfo,
	) {
		return this.sendSecurityAlert(to, name, {
			heading: "Your password was changed",
			message:
				"Your password was just changed and all devices were logged out.",
			requestInfo,
		});
	}

	// ─── Delivery ─────────────────────────────────────────────────

	private async dispatch(job: EmailJobData): Promise<void> {
		const critical = job.critical ?? false;

		try {
			if (this.queue) {
				await this.queue.enqueue(job, { wait: critical });
				return;
			}

			if (critical) {
				await this.sender.send(job);
				return;
			}

			// Best effort without a queue: send in the background
			void this.sender.send(job).catch(error => this.logFailure(job, error));
		} catch (error) {
			this.logFailure(job, error);

			if (critical) {
				throw new InternalServerErrorException(SEND_FAILED);
			}
		}
	}

	private logFailure(job: EmailJobData, error: unknown) {
		this.logger.error(
			`Failed to send "${job.template}" to ${job.to}: ${error instanceof Error ? error.message : String(error)}`,
		);
	}
}
