const UNIT_IN_SECONDS: Record<string, number> = {
	s: 1,
	m: 60,
	h: 60 * 60,
	d: 60 * 60 * 24,
	w: 60 * 60 * 24 * 7,
};

/**
 * Converts a duration such as "15m", "2h", "30d" or "900" (seconds) to seconds.
 * A plain number is treated as seconds.
 */
export function durationToSeconds(value: string | number): number {
	if (typeof value === "number") {
		return value;
	}

	const match = /^(\d+)\s*([smhdw])?$/i.exec(value.trim());

	if (!match) {
		throw new Error(
			`Invalid duration "${value}". Use a number of seconds or a value like 15m, 2h, 30d.`,
		);
	}

	const amount = Number(match[1]);
	const unit = (match[2] ?? "s").toLowerCase();

	return amount * UNIT_IN_SECONDS[unit];
}
