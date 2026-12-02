import { Request } from "express";

/**
 * Real client IP. Behind a proxy set TRUST_PROXY=true so Express fills
 * `req.ip` from X-Forwarded-For safely (the raw header can be spoofed).
 */
export const getClientIp = (req: Request): string =>
	req.ip ?? req.socket.remoteAddress ?? "";

export const getUserAgent = (req: Request): string =>
	req.headers["user-agent"] ?? "";
