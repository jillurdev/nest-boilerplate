import {
	ArgumentsHost,
	Catch,
	ExceptionFilter,
	HttpException,
	HttpStatus,
	Logger,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { Request, Response } from "express";

import { AppMessages } from "../messages/app.messages";
import { PrismaFilter } from "./prisma.filter";

interface NormalizedError {
	status: number;
	message: string;
	errors?: string[];
}

/**
 * Turns every thrown error into one consistent JSON shape:
 * { statusCode, success: false, message, errors?, timestamp, path, requestId, data: null }
 * Internal error details are logged but never sent to the client.
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
	private readonly logger = new Logger(GlobalExceptionFilter.name);

	catch(exception: unknown, host: ArgumentsHost) {
		const ctx = host.switchToHttp();
		const request = ctx.getRequest<Request>();
		const response = ctx.getResponse<Response>();

		const { status, message, errors } = this.normalize(exception);

		const line = `[${request.id ?? "-"}] ${request.method} ${request.originalUrl} -> ${status} ${message}`;

		if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
			this.logger.error(
				line,
				exception instanceof Error ? exception.stack : String(exception),
			);
		} else {
			this.logger.warn(line);
		}

		response.status(status).json({
			statusCode: status,
			success: false,
			message,
			...(errors && { errors }),
			timestamp: new Date().toISOString(),
			path: request.originalUrl,
			requestId: request.id,
			data: null,
		});
	}

	private normalize(exception: unknown): NormalizedError {
		if (exception instanceof Prisma.PrismaClientKnownRequestError) {
			return PrismaFilter.handle(exception);
		}

		if (exception instanceof HttpException) {
			const status = exception.getStatus();
			const body = exception.getResponse();

			if (typeof body === "string") {
				return { status, message: body };
			}

			const raw = (body as { message?: string | string[] }).message;

			// class-validator errors come as an array
			if (Array.isArray(raw)) {
				return { status, message: raw[0], errors: raw };
			}

			return {
				status,
				message: raw ?? exception.message ?? AppMessages.general.serverError,
			};
		}

		return {
			status: HttpStatus.INTERNAL_SERVER_ERROR,
			message: AppMessages.general.serverError,
		};
	}
}
