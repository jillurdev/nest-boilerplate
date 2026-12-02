import { durationToSeconds } from "./duration.util";

describe("durationToSeconds", () => {
	it("treats plain numbers as seconds", () => {
		expect(durationToSeconds(90)).toBe(90);
		expect(durationToSeconds("90")).toBe(90);
	});

	it("parses units", () => {
		expect(durationToSeconds("15m")).toBe(900);
		expect(durationToSeconds("2h")).toBe(7200);
		expect(durationToSeconds("30d")).toBe(2_592_000);
		expect(durationToSeconds("1w")).toBe(604_800);
	});

	it("throws on invalid input", () => {
		expect(() => durationToSeconds("abc")).toThrow();
	});
});
