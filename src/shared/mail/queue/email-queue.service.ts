import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { Queue, QueueEvents } from "bullmq";

import { configs } from "@/config";

import { EmailJobData } from "../mail.types";
import { MAIL_QUEUE } from "./mail-queue.constants";

/** Only registered when MAIL_QUEUE_ENABLED=true (needs Redis). */
@Injectable()
export class EmailQueueService implements OnModuleDestroy {
	private readonly queueEvents: QueueEvents;

	constructor(
		@InjectQueue(MAIL_QUEUE) private readonly queue: Queue<EmailJobData>,
	) {
		this.queueEvents = new QueueEvents(MAIL_QUEUE, {
			connection: { url: configs.redis.url },
		});
	}

	/**
	 * Adds the email to the queue (3 attempts, exponential backoff).
	 * `wait: true` resolves only after the worker sent it and rejects if all attempts failed.
	 */
	async enqueue(job: EmailJobData, options: { wait: boolean }): Promise<void> {
		const added = await this.queue.add(`send-${job.template}`, job, {
			attempts: 3,
			backoff: { type: "exponential", delay: 2000 },
			// A waited job must not be deleted before waitUntilFinished reads it,
			// so keep it briefly and let Redis expire it.
			removeOnComplete: options.wait ? { age: 300, count: 200 } : true,
			removeOnFail: { age: 3600, count: 500 },
		});

		if (options.wait) {
			await added.waitUntilFinished(this.queueEvents, 20_000);
		}
	}

	async onModuleDestroy() {
		await this.queueEvents.close();
	}
}
