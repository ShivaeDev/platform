import { caseIn } from "#ui/schema/caseIn.ts";
import type { Common, Plan, RowsPlan, Values } from "#ui/schema/Plan.ts";
import { byKey } from "#ui/schema/rowPaths.ts";
import { isNew, isRows, keyOf, newRow, type RowDraft, rowsIn } from "#ui/schema/rows.ts";
import { rowsOf } from "#ui/schema/rowsOf.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";
import { isTyped, nothingIn, type Place, settle, type Walk } from "#ui/schema/walk.ts";
import { valueFor } from "#ui/state/recordIn.ts";

// The empty rows that a list begins with hold their defaults like one that somebody adds, so that their ids are the same after a reload.
function rowsFrom({ defaults, stood }: Walk, { least, nullable, optional }: Common & RowsPlan, { from, home, path }: Place): readonly RowDraft[] {
	if (Array.isArray(from)) {
		return rowsOf(from, stood[path]);
	}
	function startOf(at: number): Values {
		const place = `${home}[+${at}]`;
		return Object.fromEntries(Object.entries(defaults).flatMap(([key, value]) => (key.startsWith(place) ? [[key.slice(place.length), value]] : [])));
	}
	return from === undefined && !(nullable || optional) ? Array.from({ length: least }, (_, at) => newRow(at + 1, startOf(at + 1))) : [];
}

// A row that was kept before a deploy may lack a field that the schema asks for since.
function lacks({ row }: RowsPlan, held: unknown): boolean {
	const values = valuesIn(held) ?? {};
	const fields = row.kind === "group" ? row.fields : (row.cases.get(String(caseIn(row, held))) ?? []);
	return fields.some(([name, { optional }]) => !(optional || name in values));
}

function touchedIn(typed: Values, path: string): ReadonlySet<string> {
	const inside = Object.keys(typed).filter((at) => at.startsWith(`${path}.`));
	return new Set(inside.map((at) => at.slice(path.length + 1).split(".")[0] ?? ""));
}

function empty(plan: Common & RowsPlan, from: unknown): unknown {
	if (!Array.isArray(from) && (plan.nullable || plan.optional)) {
		return nothingIn(plan, from);
	}
	return plan.optional && "wrong" in plan.read([]) ? undefined : [];
}

function readTogether({ drafts, wrong }: Walk, plan: Common & RowsPlan, path: string, values: readonly unknown[]) {
	for (const [at, words] of Object.entries(plan.accepts(values))) {
		const result = at === "" ? plan.read(values) : undefined;
		wrong[at === "" ? path : byKey(drafts, `${path}.${at}`)] = result && "wrong" in result ? result.wrong : words;
	}
}

type ReadRow = (walk: Walk, row: Plan, place: Place) => unknown;

function readStanding(walk: Walk, plan: Common & RowsPlan, place: Place, readRow: ReadRow): unknown {
	const { from, home, path } = place;
	const held = walk.typed[path];
	const isEdited = isTyped(walk, path, plan) && isRows(held);
	const all = isEdited ? held : rowsFrom(walk, plan, place);
	walk.drafts[path] = all;
	const touched = touchedIn(walk.typed, path);
	const already = Object.keys(walk.wrong).length;
	const values = rowsIn(all).map((row) => {
		const key = keyOf(row);
		const before = valueFor(plan.row, row.from);
		const value = readRow({ ...walk, defaults: row.start ?? walk.defaults }, plan.row, {
			from: before,
			home: row.start === undefined ? `${home}[${isNew(row) ? key : ""}]` : "",
			path: `${path}.${key}`,
		});
		return touched.has(key) || row.from === undefined || lacks(plan, before) ? value : before;
	});
	if (!isEdited && touched.size === 0 && (from !== undefined || plan.nullable || plan.optional)) {
		return from === undefined ? nothingIn(plan, from) : from;
	}
	if (values.length === 0) {
		const none = empty(plan, from);
		return Array.isArray(none) ? settle(walk, path, plan.read(none)) : none;
	}
	if (Object.keys(walk.wrong).length === already) {
		readTogether(walk, plan, path, values);
	}
	return values;
}

export function readRows(walk: Walk, plan: Common & RowsPlan, place: Place, readRow: ReadRow): unknown {
	const { path } = place;
	const held = walk.typed[path];
	if (!isTyped(walk, path, plan) || isRows(held)) {
		return readStanding(walk, plan, place, readRow);
	}
	walk.drafts[path] = held;
	return held === null || held === undefined ? held : settle(walk, path, plan.read(held));
}
