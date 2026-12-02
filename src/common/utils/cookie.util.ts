import { CookieOptions, Response } from "express";

import { configs } from "@/config";
import { COOKIE_NAMES } from "../constants";

const baseOptions = (): CookieOptions => ({
	httpOnly: true,
	secure: configs.cookies.secure,
	sameSite: configs.cookies.sameSite,
	domain: configs.cookies.domain,
	path: "/",
});

export function setAuthCookies(
	res: Response,
	tokens: { accessToken: string; refreshToken: string },
) {
	res.cookie(COOKIE_NAMES.ACCESS_TOKEN, tokens.accessToken, {
		...baseOptions(),
		maxAge: configs.jwt.accessExpiresInSec * 1000,
	});

	res.cookie(COOKIE_NAMES.REFRESH_TOKEN, tokens.refreshToken, {
		...baseOptions(),
		maxAge: configs.jwt.refreshExpiresInSec * 1000,
	});
}

export function clearAuthCookies(res: Response) {
	res.clearCookie(COOKIE_NAMES.ACCESS_TOKEN, baseOptions());
	res.clearCookie(COOKIE_NAMES.REFRESH_TOKEN, baseOptions());
}
