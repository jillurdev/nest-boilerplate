export interface JwtPayload {
	/** user id */
	sub: string;
	/** session id (refreshTokenId) */
	sid: string;
}
