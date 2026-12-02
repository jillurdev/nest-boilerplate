import { respond } from "./response.helper";

export type PaginationMeta = {
	page: number;
	limit: number;
	total: number;
	totalPages: number;
	hasNext: boolean;
	hasPrev: boolean;
};

export function paginate<T>(
	items: T[],
	total: number,
	query: { page: number; limit: number },
	message?: string,
) {
	const totalPages = Math.ceil(total / query.limit);

	const meta: PaginationMeta = {
		page: query.page,
		limit: query.limit,
		total,
		totalPages,
		hasNext: query.page < totalPages,
		hasPrev: query.page > 1,
	};

	return respond(items, message, meta);
}
