import { mayBeBlank } from "#ui/schema/mayBeBlank.ts";
import { shownIn } from "#ui/sheet/Cell.ts";
import type { Column } from "#ui/sheet/columnsOf.ts";
import type { Line } from "#ui/sheet/Line.ts";

// Where each column stands in the file. NOT_HERE is an answer, and no place at all is a question that nobody answered yet. With TWICE two columns of the
// file have this name, and nobody but the person knows which is meant.
export type Places = Readonly<Record<string, number>>;
export const NOT_HERE = -1;
export const TWICE = -2;
export const UNANSWERED = -3;

function plain(text: string) {
	return text
		.normalize("NFKD")
		.replace(/[^\p{L}\p{N}]/gu, "")
		.toLowerCase();
}

export function placesIn(headings: Line | undefined, columns: readonly Column[]): Places {
	const names = (headings?.cells ?? []).map((cell) => plain(shownIn(cell)));
	return Object.fromEntries(
		columns.flatMap(({ name, path }) => {
			const [one, ...others] = names.flatMap((each, place) => (each === plain(name) ? [place] : []));
			return one === undefined ? [] : [[path, others.length === 0 ? one : TWICE]];
		}),
	);
}

export function isNeeded({ plan }: Column) {
	return !["flag", "list", "many"].includes(plan.kind) && plan.start === undefined && !mayBeBlank(plan);
}

// A missing column would fill every row with no, or with an empty text. Only a person can say that, and also whether one that nothing takes is ours under
// another name.
export function isOpen(column: Column, place: number | undefined, hasOthers: boolean) {
	const { nullable, optional, start } = column.plan;
	if (place === undefined) {
		return hasOthers || isNeeded(column) || !(nullable || optional || start !== undefined);
	}
	return place === TWICE;
}

export function takenTwice(columns: readonly Column[], places: Places): readonly Column[] {
	const at = columns.map(({ path }) => places[path] ?? NOT_HERE);
	const twice = at.find((place, nth) => place >= 0 && at.indexOf(place) !== nth);
	return twice === undefined ? [] : columns.filter((_, nth) => at[nth] === twice);
}
