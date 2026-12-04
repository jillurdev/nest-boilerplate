import { INestApplication, Type } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

import { configs } from "@/config";
import { AdminModule } from "@/modules/admin/admin.module";
import { AuthModule } from "@/modules/auth/auth.module";
import { HealthModule } from "@/modules/health/health.module";
import { NotificationsModule } from "@/modules/notifications/notifications.module";
import { UsersModule } from "@/modules/users/users.module";

export const SWAGGER_PATH = "api/docs";

interface ApiDefinition {
	/** Used in the JSON url: /api/docs/<key>.json */
	key: string;
	/** Label shown in the dropdown */
	name: string;
	description: string;
	/** Only controllers from these modules are listed in this definition */
	modules: Type<unknown>[];
}

/**
 * Each entry becomes one option in the Swagger UI dropdown.
 * To add another API (e.g. a "Partner API"), add an entry here.
 */
const DEFINITIONS: ApiDefinition[] = [
	{
		key: "user",
		name: "👤 User API",
		description:
			"Endpoints for end users: sign up with a 6-digit email code, log in (password or code), manage profile, settings, sessions and notifications.",
		modules: [HealthModule, AuthModule, UsersModule, NotificationsModule],
	},
	{
		key: "admin",
		name: "🛡️ Staff & Admin API",
		description:
			"Endpoints for staff and admins (`/admin/*`). Roles: STAFF can read, ADMIN can create / suspend users, OWNER can change roles.",
		modules: [AdminModule],
	},
];

/** One Swagger UI page at /api/docs with a definition dropdown at the top. */
export function setupSwagger(app: INestApplication) {
	const urls = DEFINITIONS.map(({ key, name }) => ({
		name,
		url: `/${SWAGGER_PATH}/${key}.json`,
	}));

	DEFINITIONS.forEach((definition, index) => {
		const document = SwaggerModule.createDocument(
			app,
			new DocumentBuilder()
				.setTitle(`${configs.app.name} — ${definition.name}`)
				.setDescription(definition.description)
				.setVersion("1.0.0")
				.addBearerAuth()
				.addCookieAuth("accessToken")
				.build(),
			{ include: definition.modules },
		);

		const isPrimary = index === 0;

		SwaggerModule.setup(
			isPrimary ? SWAGGER_PATH : `${SWAGGER_PATH}-${definition.key}`,
			app,
			document,
			{
				// Only the first call renders the UI; the others just serve their JSON
				ui: isPrimary,
				explorer: true,
				jsonDocumentUrl: `${SWAGGER_PATH}/${definition.key}.json`,
				customSiteTitle: `${configs.app.name} API Docs`,
				swaggerOptions: {
					persistAuthorization: true,
					tagsSorter: "alpha",
					urls,
				},
			},
		);
	});
}
