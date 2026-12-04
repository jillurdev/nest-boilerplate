import { applyDecorators } from "@nestjs/common";
import { Transform } from "class-transformer";

/** Trims and lower-cases an email before validation. */
export const NormalizeEmail = () =>
	applyDecorators(
		Transform(({ value }) =>
			typeof value === "string" ? value.trim().toLowerCase() : value,
		),
	);

/** Same as NormalizeEmail, named for usernames. */
export const Lowercase = NormalizeEmail;

/** Trims a string before validation. */
export const Trim = () =>
	applyDecorators(
		Transform(({ value }) =>
			typeof value === "string" ? value.trim() : value,
		),
	);
