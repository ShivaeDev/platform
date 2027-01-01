import { sizeOf } from "#readings.ts";
import type { ReadMark } from "#readMarks.ts";

// What a glance at the chart tells: how many rows there are, and how low and how high each line goes.
export function overview(names: readonly string[], marks: readonly ReadMark[], words: (value: number) => string, sideways: boolean) {
	const [first, last] = [names[0], names.at(-1)];
	const rows = names.length === 1 ? "1 row" : `${names.length} rows${sideways || first === last ? "" : `, ${first} to ${last}`}`;
	const reached = marks.flatMap(({ kind, name, spans, unfinished }) => {
		const values = spans.flatMap((span, row) => (span === undefined || unfinished.has(row) ? [] : [{ row, value: sizeOf(kind, span) }]));
		const [some] = values;
		if (kind === "band" || some === undefined || names.length === 1) {
			return [];
		}
		const low = values.reduce((least, each) => (each.value < least.value ? each : least), some);
		const high = values.reduce((most, each) => (each.value > most.value ? each : most), some);
		return low.value === high.value
			? [`${name}: always ${words(low.value)}`]
			: [`${name}: lowest ${words(low.value)} at ${names[low.row]}, highest ${words(high.value)} at ${names[high.row]}`];
	});
	return `${[rows, ...reached].join(". ")}.`;
}
