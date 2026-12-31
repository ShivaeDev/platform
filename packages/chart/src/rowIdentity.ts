import { Hash, Schema } from "effect";

const Content = Schema.Number;
export const RowIdentity = Schema.Struct({ content: Content, name: Schema.String });
export const MarkedRow = Schema.Struct({
	...RowIdentity.fields,
	after: Schema.Array(Content),
	before: Schema.Array(Content),
	index: Schema.Int,
	// Where the row stood when the pointer marked it. Nothing for the keyboard.
	stood: Schema.NullOr(Schema.Number),
});

type Identity = typeof RowIdentity.Type;
type MarkedRow = typeof MarkedRow.Type;

export function identityOf<Row>(row: Row, name: string): Identity {
	return { content: Hash.hash(row), name };
}

export function markedAt(rows: readonly Identity[], index: number, stood: number | null): MarkedRow | null {
	const row = rows[index];
	if (row === undefined) {
		return null;
	}
	const { name } = row;
	function namesakes(some: readonly Identity[]) {
		return some.flatMap((each) => (each.name === name ? [each.content] : []));
	}
	return { ...row, after: namesakes(rows.slice(index + 1)), before: namesakes(rows.slice(0, index)), index, stood };
}

// Rows come and go, and one that still runs changes. So a row is known by what is in it, and else by its name,
// between the same namesakes as before. One that left is not taken for another run of its day.
export function whereIs(rows: readonly Identity[], wanted: MarkedRow | null) {
	if (wanted === null) {
		return undefined;
	}
	const { after, before, content, index: was, name } = wanted;
	if (rows[was]?.content === content) {
		return was;
	}
	const all = rows.map((row, index) => ({ ...row, index }));
	function closest(among: typeof all) {
		const [first, ...others] = among;
		return others.reduce((best, each) => (Math.abs(each.index - was) < Math.abs((best?.index ?? 0) - was) ? each : best), first)?.index;
	}
	const same = closest(all.filter((row) => row.content === content));
	if (same !== undefined) {
		return same;
	}
	const namesakes = all.filter((row) => row.name === name);
	const [earlier, later] = [new Set(before), new Set(after)];
	const from = namesakes.findLastIndex((row) => earlier.has(row.content));
	const to = namesakes.findIndex((row) => later.has(row.content));
	const between = namesakes.slice(from + 1, to === -1 ? undefined : to).filter((row) => !(earlier.has(row.content) || later.has(row.content)));
	if (later.size > 0) {
		return to === -1 ? undefined : between.at(from === -1 ? -1 : 0)?.index;
	}
	if (earlier.size > 0) {
		return from === -1 ? undefined : between[0]?.index;
	}
	return closest(between);
}
