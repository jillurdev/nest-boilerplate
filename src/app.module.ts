import { CacheModule } from "@nestjs/cache-manager";
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";

import { RolesGuard } from "./common/guards";
import { GlobalExceptionFilter } from "./common/filters";
import { ResponseInterceptor } from "./common/interceptors";
import { configs, envValidationSchema } from "./config";
import { PrismaModule } from "./database/prisma/prisma.module";
import { AdminModule } from "./modules/admin/admin.module";
import { AuthModule } from "./modules/auth/auth.module";
import { JwtAuthGuard } from "./modules/auth/guards/jwt-auth.guard";
import { HealthModule } from "./modules/health/health.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { UsersModule } from "./modules/users/users.module";
import { AuditModule } from "./shared/audit/audit.module";
import { MailModule } from "./shared/mail/mail.module";

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			cache: true,
			expandVariables: true,
			validationSchema: envValidationSchema,
		}),

		// In-memory cache (swap the store for Redis when you need it)
		CacheModule.register({ isGlobal: true, ttl: 5 * 60 * 1000 }),

		// Global rate limit. Tighten single routes with @Throttle(...)
		ThrottlerModule.forRoot([
			{
				name: "default",
				ttl: configs.throttle.ttlMs,
				limit: configs.throttle.limit,
			},
		]),

		// Infrastructure
		PrismaModule,
		MailModule,
		AuditModule,

		// User-facing API
		HealthModule,
		AuthModule,
		UsersModule,
		NotificationsModule,

		// Staff & admin API (/admin/*) — add yours here
		AdminModule,
	],

	providers: [
		// Guards run in this order: rate limit → authentication → authorization
		{ provide: APP_GUARD, useClass: ThrottlerGuard },
		{ provide: APP_GUARD, useClass: JwtAuthGuard },
		{ provide: APP_GUARD, useClass: RolesGuard },

		{ provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
		{ provide: APP_FILTER, useClass: GlobalExceptionFilter },
	],
})
export class AppModule {}
