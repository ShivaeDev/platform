import type { Column } from "#ui/sheet/columnsOf.ts";
import { headingsOf, leftOut, sampleOf } from "#ui/sheet/headingsOf.ts";
import type { Sheet } from "#ui/sheet/Line.ts";
import type { Opened, Told } from "#ui/sheet/Opened.ts";
import { isNeeded, isOpen, NOT_HERE, placesIn, TWICE, UNANSWERED } from "#ui/sheet/places.ts";

// What the headings don't say. Where a row needs one of them, all stand in sight, because whoever calls the name differently calls the fee
// differently too. They stay there once they are answered.
export function unnamedIn(columns: readonly Column[], { lines }: Sheet, { head }: Told) {
	const named = placesIn(lines[head], columns);
	const unnamed = columns.filter(({ path }) => (named[path] ?? TWICE) === TWICE);
	const hasOthers = leftOut(lines, { head, places: named }).length > 0;
	return unnamed.some((column) => isOpen(column, named[column.path], hasOthers)) ? unnamed : [];
}

export function picksOf(columns: readonly Column[], { lines }: Sheet, { head, places }: Told): Opened["others"] {
	const headings = headingsOf(lines, head).map(([place, name]) => {
		const sample = sampleOf(lines, head, place);
		return [place, sample === "" ? name : `${name} (${sample})`] as const;
	});
	return columns.map((column) => {
		const place = places[column.path] ?? UNANSWERED;
		const unanswered = place < NOT_HERE ? [[place, "Pick one"] as const] : [];
		const missing = isNeeded(column) ? [] : [[NOT_HERE, "Not in this file"] as const];
		return { name: column.name, options: [...unanswered, ...missing, ...headings], path: column.path, place };
	});
}
