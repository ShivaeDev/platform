import { apart } from "#apart.ts";
import type { Cell, ReadColumn } from "#ReadColumn.ts";

export interface Line<M> {
	readonly cells: readonly Cell<M>[];
	readonly key: string;
	readonly row: object;
}

// Rows without an id go by what they show, up to where that is theirs alone.
function namesOf<M>(rows: readonly (readonly Cell<M>[])[]) {
	let names = rows.map(() => "");
	for (const place of rows[0]?.keys() ?? []) {
		const twins = Map.groupBy(names, (name) => name);
		names = names.map((name, at) => (twins.get(name)?.length === 1 ? name : `${name} ${rows[at]?.[place]?.text}`));
	}
	return names;
}

export function readRows<M>(rows: readonly { readonly id?: number | string }[], columns: readonly ReadColumn<M>[]): readonly Line<M>[] {
	const cells = rows.map((row) => columns.map(({ read }) => read(row)));
	const named = rows.some(({ id }) => id === undefined) ? namesOf(cells) : [];
	const twins = Map.groupBy(rows, ({ id }) => `${id}`);
	function keyOf({ id }: { readonly id?: number | string }, place: number) {
		if (id === undefined) {
			return `${named[place]}`;
		}
		// Rows that share an id go by all they show too, or a tick would pass from one to the other.
		return twins.get(`${id}`)?.length === 1 ? `${id}` : [id, ...(cells[place] ?? []).map(({ text }) => text)].join(" ");
	}
	const keys = apart(rows.map(keyOf));
	return rows.map((row, place) => ({ cells: cells[place] ?? [], key: keys[place] ?? "", row }));
}
