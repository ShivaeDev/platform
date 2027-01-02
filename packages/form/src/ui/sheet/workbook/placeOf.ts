const LAST_COLUMN = 16_384;
const LETTERS = 26;
const SUM = /^(?:SUM|SUBTOTAL)\((?:\d+,)?\$?(?<from>[A-Z]{1,3})\$?(?<first>\d+):\$?(?<to>[A-Z]{1,3})\$?(?<last>\d+)/u;
const WHOLE_COLUMN = /^(?:SUM|SUBTOTAL)\((?:\d+,)?[^()[\]!,]*\[[^[\]]+\]\)$/u;

// Where a cell says that it stands, from 0, and -1 for a place that no sheet has.
export function placeOf(reference: string) {
	const { column = "" } = /^(?<column>[A-Z]{1,3})\d+$/u.exec(reference)?.groups ?? {};
	const place = [...column].reduce((sum, letter) => sum * LETTERS + letter.charCodeAt(0) - "A".charCodeAt(0) + 1, 0) - 1;
	return place < LAST_COLUMN ? place : -1;
}

export function spanOf(area: string | undefined) {
	const [from = "", to = from] = (area ?? "").split(":");
	return { first: Number(/\d+$/u.exec(from)?.[0]), last: Number(/\d+$/u.exec(to)?.[0]), place: placeOf(from) };
}

// =SUM(C2:C40) below its own column, or =SUBTOTAL(109,Club[Fee]) below a table. A file keeps the English name of a function, whatever language its Excel speaks.
export function addsUp(formula: string, place: number) {
	if (WHOLE_COLUMN.test(formula)) {
		return true;
	}
	const { first, from, last, to } = SUM.exec(formula)?.groups ?? {};
	return from !== undefined && from === to && first !== last && placeOf(`${from}1`) === place;
}
