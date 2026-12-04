import { OnWorkerEvent, Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@nestjs/common";
import { Job } from "bullmq";

import { MailSenderService } from "../mail-sender.service";
import { EmailJobData } from "../mail.types";
import { MAIL_QUEUE } from "./mail-queue.constants";

/**
 * Sends queued emails. Runs inside the API process by default; to scale it
 * separately, start a second Nest app that imports MailModule and no controllers.
 */
@Processor(MAIL_QUEUE, { concurrency: 5 })
export class EmailProcessor extends WorkerHost {
	private readonly logger = new Logger(EmailProcessor.name);

	constructor(private readonly sender: MailSenderService) {
		super();
	}

	async process(job: Job<EmailJobData>): Promise<void> {
		// Throws on failure so BullMQ retries the job
		await this.sender.send(job.data);
	}

	@OnWorkerEvent("ready")
	onReady() {
		this.logger.log(`[${MAIL_QUEUE}] worker connected to Redis and ready`);
	}

	@OnWorkerEvent("error")
	onError(error: Error) {
		this.logger.error(`[${MAIL_QUEUE}] worker error: ${error.message}`);
	}

	@OnWorkerEvent("failed")
	onFailed(job: Job | undefined, error: Error) {
		this.logger.warn(
			`[${MAIL_QUEUE}] job ${job?.id} failed (attempt ${job?.attemptsMade}): ${error.message}`,
		);
	}
}
