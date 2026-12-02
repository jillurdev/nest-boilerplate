export type ResponseMeta = Record<string, unknown>;

/**
 * Return this from a controller/service to control the `message` and `meta`
 * of the standard response envelope. Anything else you return is wrapped as `data`.
 */
export class ResponsePayload<T = unknown> {
	constructor(
		public readonly data: T,
		public readonly message?: string,
		public readonly meta?: ResponseMeta,
	) {}
}

export const respond = <T>(data: T, message?: string, meta?: ResponseMeta) =>
	new ResponsePayload<T>(data, message, meta);
