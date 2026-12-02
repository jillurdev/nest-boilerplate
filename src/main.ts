import { Logger, ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import helmet from "helmet";

import { AppModule } from "./app.module";
import { requestIdMiddleware } from "./common/middleware/request-id.middleware";
import { configs } from "./config";

async function bootstrap() {
	const app = await NestFactory.create<NestExpressApplication>(AppModule);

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
			if (!origin || configs.app.allowedOrigins.includes(origin)) {
				return callback(null, true);
			}

			callback(new Error("Not allowed by CORS"));
		},
		credentials: true,
	});

	// ─── Swagger (disabled in production) ────────────────────
	if (!configs.app.isProduction) {
		const document = SwaggerModule.createDocument(
			app,
			new DocumentBuilder()
				.setTitle(`${configs.app.name} API`)
				.setDescription(`API documentation for ${configs.app.name}`)
				.setVersion("1.0.0")
				.addBearerAuth()
				.addCookieAuth("accessToken")
				.build(),
		);

		SwaggerModule.setup("api/docs", app, document, {
			swaggerOptions: { persistAuthorization: true },
		});
	}

	await app.listen(configs.app.port);

	const logger = new Logger("Bootstrap");
	const host = await app.getUrl();

	logger.log(`🚀 Server running on ${host}`);
	logger.log(`🌍 Environment: ${configs.app.env}`);
	logger.log(`📦 API base: ${host}/${configs.app.globalPrefix}`);

	if (!configs.app.isProduction) {
		logger.log(`📄 Swagger: ${host}/api/docs`);
	}
}

void bootstrap();
