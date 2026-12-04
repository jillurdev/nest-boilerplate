import { HttpStatus } from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { AppMessages } from "../messages/app.messages";

export interface PrismaErrorResponse {
	status: number;
	message: string;
}

export class PrismaFilter {
	/** Works with both the classic engine (`meta.target`) and driver adapters. */
	private static uniqueFields(
		error: Prisma.PrismaClientKnownRequestError,
	): string[] {
		const meta = error.meta as Record<string, any> | undefined;

		const target = meta?.target;
		if (Array.isArray(target)) return target.map(String);
		if (typeof target === "string") return [target];

		const fields = meta?.driverAdapterError?.cause?.constraint?.fields;
		return Array.isArray(fields) ? fields.map(String) : [];
	}

	static handle(
		error: Prisma.PrismaClientKnownRequestError,
	): PrismaErrorResponse {
		switch (error.code) {
			case "P2000":
				return {
					status: HttpStatus.BAD_REQUEST,
					message: "One or more values are too long",
				};

			case "P2001":
			case "P2025":
				return {
					status: HttpStatus.NOT_FOUND,
					message: AppMessages.general.notFound,
				};

			case "P2002": {
				const fields = this.uniqueFields(error);

				if (fields.includes("email")) {
					return {
						status: HttpStatus.CONFLICT,
						message: AppMessages.user.emailExists,
					};
				}

				if (fields.includes("username")) {
					return {
						status: HttpStatus.CONFLICT,
						message: AppMessages.user.usernameExists,
					};
				}

				if (fields.includes("phone")) {
					return {
						status: HttpStatus.CONFLICT,
						message: AppMessages.user.phoneExists,
					};
				}

				return {
					status: HttpStatus.CONFLICT,
					message: "Duplicate record already exists",
				};
			}

			case "P2003":
				return {
					status: HttpStatus.BAD_REQUEST,
					message: "Related resource not found",
				};

			case "P2014":
				return {
					status: HttpStatus.CONFLICT,
					message: "Database relation constraint failed",
				};

			case "P2024":
				return {
					status: HttpStatus.SERVICE_UNAVAILABLE,
					message: "Database connection timeout",
				};

			case "P2034":
				return {
					status: HttpStatus.CONFLICT,
					message: "Database transaction failed. Please try again",
				};

			default:
				return {
					status: HttpStatus.INTERNAL_SERVER_ERROR,
					message: AppMessages.general.serverError,
				};
		}
	}
}
