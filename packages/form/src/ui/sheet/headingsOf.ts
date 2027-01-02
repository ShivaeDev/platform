import { shownIn } from "#ui/sheet/Cell.ts";
import type { Headings } from "#ui/sheet/findHeadings.ts";
import type { Line } from "#ui/sheet/Line.ts";

const LETTERS = 26;
const LONGEST = 24;

export function letter(place: number): string {
	return (place < LETTERS ? "" : letter(Math.floor(place / LETTERS) - 1)) + String.fromCharCode("A".charCodeAt(0) + (place % LETTERS));
}

function filledIn(lines: readonly Line[], head: number): ReadonlySet<number> {
	const filled = new Set<number>();
	for (const { cells } of lines.slice(head + 1)) {
		for (const [place, cell] of cells.entries()) {
			if (shownIn(cell) !== "") {
				filled.add(place);
			}
		}
	}
	return filled;
}

// Each column that holds anything, by its heading, and by Excel's letter where that doesn't tell it from the others.
export function headingsOf(lines: readonly Line[], head: number): readonly (readonly [place: number, name: string])[] {
	const names = (lines[head]?.cells ?? []).map(shownIn);
	const times = Map.groupBy(names, (name) => name);
	const named = names.flatMap((name, place) => (name === "" ? [] : [place]));
	return [...new Set([...named, ...filledIn(lines, head)])]
		.sort((one, other) => one - other)
		.map((place) => {
			const name = names[place] ?? "";
			if (name === "") {
				return [place, `Column ${letter(place)}`];
			}
			return [place, times.get(name)?.length === 1 ? name : `${name} (column ${letter(place)})`];
		});
}

// The first words in a column, by which a person knows it again.
export function sampleOf(lines: readonly Line[], head: number, place: number) {
	const line = lines.slice(head + 1).find(({ cells }) => shownIn(cells[place]) !== "");
	const words = shownIn(line?.cells[place]);
	return words.length > LONGEST ? `${words.slice(0, LONGEST)}…` : words;
}

export function leftOut(lines: readonly Line[], { head, places }: Headings) {
	const taken = new Set(Object.values(places));
	const filled = filledIn(lines, head);
	return headingsOf(lines, head).flatMap(([place, name]) => (taken.has(place) || !filled.has(place) ? [] : [name]));
}
