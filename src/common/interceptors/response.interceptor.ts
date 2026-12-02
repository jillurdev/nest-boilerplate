import {
	CallHandler,
	ExecutionContext,
	Injectable,
	NestInterceptor,
	StreamableFile,
} from "@nestjs/common";
import { Request, Response } from "express";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";

import { AppMessages } from "../messages/app.messages";
import { ResponsePayload } from "../helpers/response.helper";

/**
 * Wraps every successful response in:
 * { statusCode, success, message, timestamp, requestId, meta?, data }
 */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
	intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
		const http = context.switchToHttp();
		const request = http.getRequest<Request>();
		const response = http.getResponse<Response>();

		return next.handle().pipe(
			map(body => {
				// Files / streams must be sent untouched
				if (body instanceof StreamableFile) {
					return body;
				}

				const payload =
					body instanceof ResponsePayload
						? body
						: new ResponsePayload(body ?? null);

				return {
					statusCode: response.statusCode,
					success: true,
					message: payload.message ?? AppMessages.general.success,
					timestamp: new Date().toISOString(),
					requestId: request.id,
					...(payload.meta && { meta: payload.meta }),
					data: payload.data ?? null,
				};
			}),
		);
	}
}
