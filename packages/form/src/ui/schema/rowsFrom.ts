import type { Common, RowsPlan, Values } from "#ui/schema/Plan.ts";
import { newRow, type RowDraft } from "#ui/schema/rows.ts";
import { rowsOf } from "#ui/schema/rowsOf.ts";
import type { Place, Walk } from "#ui/schema/walk.ts";

// The empty rows that a list begins with hold their defaults like one that somebody adds, so that their ids are the same after a reload.
export function rowsFrom(walk: Walk, plan: Common & RowsPlan, place: Place): readonly RowDraft[] {
	const { defaults, stood } = walk;
	const { least, nullable, optional } = plan;
	const { from, home, path } = place;
	if (Array.isArray(from)) {
		return rowsOf(plan, from, stood[path]);
	}
	function startOf(at: number): Values {
		const begins = `${home}[+${at}]`;
		return Object.fromEntries(
			Object.entries(defaults).flatMap(([key, value]) => (key.startsWith(begins) ? [[key.slice(begins.length), value]] : [])),
		);
	}
	return from === undefined && !(nullable || optional) ? Array.from({ length: least }, (_, at) => newRow(at + 1, startOf(at + 1))) : [];
}
