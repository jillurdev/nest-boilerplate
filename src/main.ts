import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";

import { AppModule } from "./app.module";
import { configureApp } from "./bootstrap/app.setup";
import { SWAGGER_PATH, setupSwagger } from "./bootstrap/swagger.setup";
import { configs } from "./config";

async function bootstrap() {
	const app = await NestFactory.create<NestExpressApplication>(AppModule);

	configureApp(app);

	// Swagger is never exposed in production
	if (!configs.app.isProduction) {
		setupSwagger(app);
	}

	await app.listen(configs.app.port);

	const logger = new Logger("Bootstrap");
	const host = await app.getUrl();

	logger.log(`🚀 Server running on ${host}`);
	logger.log(`🌍 Environment: ${configs.app.env}`);
	logger.log(`📦 API base: ${host}/${configs.app.globalPrefix}`);

	if (!configs.app.isProduction) {
		logger.log(`📄 Swagger: ${host}/${SWAGGER_PATH}`);
	}
}

void bootstrap();
