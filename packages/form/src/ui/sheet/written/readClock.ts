import type { Read } from "#ui/sheet/written/Writing.ts";

const CLOCK = /^(?<hours>\d{1,2})[:.](?<minutes>\d{2})(?::00)?\s?(?<half>[ap]m)?$/iu;

export function readClock(given: string): Read {
	const text = given.trim();
	if (text === "") {
		return { text };
	}
	const { half, hours = "", minutes = "" } = CLOCK.exec(text)?.groups ?? {};
	const hour = half === undefined ? Number(hours) : (Number(hours) % 12) + (half.toLowerCase() === "pm" ? 12 : 0);
	return hours === "" || hour > 23 || Number(minutes) > 59
		? { wrong: "Write the time as 18:30" }
		: { text: `${String(hour).padStart(2, "0")}:${minutes}` };
}
