import type { Content } from "#ChartOptions.ts";
import { readingsOf } from "#readings.ts";
import type { ReadMark } from "#readMarks.ts";
import { textOf } from "#textOf.ts";

interface Heard<M> {
	readonly details: Content<M>;
	readonly name: string;
	readonly row: number;
	// Whether each value says which mark it belongs to.
	readonly several: boolean;
	readonly shown: readonly ReadMark[];
	readonly spoken: (value: number) => string;
}

// What the slider says of a row, which is what the tip shows.
export function heard<M>({ details, name, row, several, shown, spoken }: Heard<M>) {
	const readings = readingsOf(row, shown, { to: " to ", words: spoken });
	const values = readings.map(({ mark, words }) => (several ? `${mark.name} ${words}` : words));
	const more = textOf(details);
	return `${name}: ${[...(values.length === 0 ? ["no value"] : values), ...(more === "" ? [] : [more])].join(", ")}`;
}
