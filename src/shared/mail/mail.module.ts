import { BullModule } from "@nestjs/bullmq";
import { Global, Module } from "@nestjs/common";

import { configs } from "@/config";

import { MailSenderService } from "./mail-sender.service";
import { MailService } from "./mail.service";
import { EmailProcessor } from "./queue/email.processor";
import { EmailQueueService } from "./queue/email-queue.service";
import { MAIL_QUEUE } from "./queue/mail-queue.constants";

const queueEnabled = configs.mail.queueEnabled;

/**
 * MAIL_QUEUE_ENABLED=true  registers BullMQ (Redis), the queue and its worker.
 * MAIL_QUEUE_ENABLED=false (default) needs no Redis; emails are sent directly.
 */
@Global()
@Module({
	imports: queueEnabled
		? [
				BullModule.forRoot({
					connection: { url: configs.redis.url, maxRetriesPerRequest: null },
				}),
				BullModule.registerQueue({ name: MAIL_QUEUE }),
			]
		: [],
	providers: [
		MailSenderService,
		MailService,
		...(queueEnabled ? [EmailQueueService, EmailProcessor] : []),
	],
	exports: [MailService],
})
export class MailModule {}
