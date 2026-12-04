import { ValidationPipe } from "@nestjs/common";
import { NestExpressApplication } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import helmet from "helmet";

import { requestIdMiddleware } from "@/common/middleware/request-id.middleware";
import { configs } from "@/config";

/** Everything that configures the HTTP layer (kept out of main.ts). */
export function configureApp(app: NestExpressApplication) {
	if (configs.app.trustProxy) {
		app.set("trust proxy", 1);
	}

	app.setGlobalPrefix(configs.app.globalPrefix);
	app.enableShutdownHooks();

	// ─── Middleware ──────────────────────────────────────────
	app.use(requestIdMiddleware);
	app.use(
		helmet({
			// Swagger UI needs inline scripts, so CSP is only enforced in production
			contentSecurityPolicy: configs.app.isProduction ? undefined : false,
		}),
	);
	app.use(cookieParser());

	// ─── Validation ──────────────────────────────────────────
	app.useGlobalPipes(
		new ValidationPipe({
			whitelist: true,
			forbidNonWhitelisted: true,
			transform: true,
			stopAtFirstError: true,
			transformOptions: { enableImplicitConversion: true },
		}),
	);

	// ─── CORS ────────────────────────────────────────────────
	app.enableCors({
		origin: (origin, callback) => {
			// No Origin header = server-to-server / curl / mobile app
			callback(null, !origin || configs.app.allowedOrigins.includes(origin));
		},
		credentials: true,
	});
}
