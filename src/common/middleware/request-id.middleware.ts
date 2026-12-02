import { randomUUID } from "crypto";
import { NextFunction, Request, Response } from "express";

const VALID_ID = /^[\w-]{8,100}$/;

/** Tags every request with an id (x-request-id) for log correlation. */
export function requestIdMiddleware(
	req: Request,
	res: Response,
	next: NextFunction,
) {
	const incoming = req.headers["x-request-id"];
	const id =
		typeof incoming === "string" && VALID_ID.test(incoming)
			? incoming
			: randomUUID();

	req.id = id;
	res.setHeader("x-request-id", id);

	next();
}
