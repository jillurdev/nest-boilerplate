import { Request } from "express";

import { SecurityRequestInfo } from "@/shared/mail/mail.types";

import { getDeviceName, getPlatform } from "./device.util";
import { getClientIp, getUserAgent } from "./request.util";

/**
 * Builds the "device / platform / IP / time" block attached to security emails.
 * `location` is left out on purpose (it needs a GeoIP database); the template
 * simply hides it. Plug a GeoIP lookup in here if you want it.
 */
export function buildRequestInfo(req: Request): SecurityRequestInfo {
	const userAgent = getUserAgent(req);

	return {
		device: getDeviceName(userAgent),
		platform: getPlatform(userAgent),
		ipAddress: getClientIp(req) || "Unknown IP",
		time: new Date().toUTCString(),
	};
}
