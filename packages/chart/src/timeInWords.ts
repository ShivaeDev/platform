const UNITS = [
	["d", 86_400, "day"],
	["h", 3600, "hour"],
	["m", 60, "minute"],
	["s", 1, "second"],
] as const;

function finest(seconds: number) {
	if (seconds < 3600) {
		return 1;
	}
	return seconds < 86_400 ? 60 : 3600;
}

// The two largest parts, such as 2m 5s, which is as exactly as anybody reads a chart.
export function timeInWords(millis: number): string {
	if (millis < 0) {
		return `-${timeInWords(-millis)}`;
	}
	if (millis > 0 && millis < 999.5) {
		return `${Number(millis.toPrecision(3))}ms`;
	}
	const seconds = millis / 1000;
	if (seconds < 59.95) {
		return `${Number(seconds.toFixed(1))}s`;
	}
	let left = Math.round(seconds / finest(seconds)) * finest(seconds);
	const parts = UNITS.flatMap(([name, size]) => {
		const count = Math.floor(left / size);
		left -= count * size;
		return count === 0 ? [] : [`${count}${name}`];
	});
	return parts.join(" ");
}

const NAMES: Readonly<Record<string, string>> = { ...Object.fromEntries(UNITS.map(([short, , name]) => [short, name])), ms: "millisecond" };

export function timeAloud(millis: number) {
	return timeInWords(millis).replaceAll(
		/(?<count>[\d.]+)(?<unit>[a-z]+)/gu,
		(_, count: string, unit: string) => `${count} ${NAMES[unit]}${count === "1" ? "" : "s"}`,
	);
}
