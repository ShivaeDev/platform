import { defaultsAt } from "#adapters/defaultsOf.ts";
import { entryRows, rowPlan, withUnnamed } from "#ui/schema/entryRows.ts";
import { mergedRows, touchedIn } from "#ui/schema/mergedRows.ts";
import type { Common, Plan, RowsPlan } from "#ui/schema/Plan.ts";
import { fieldsIn, keyIn } from "#ui/schema/records.ts";
import { within } from "#ui/schema/rowPaths.ts";
import { isRows, keyOf, type RowDraft, rowsIn } from "#ui/schema/rows.ts";
import { rowsFrom } from "#ui/schema/rowsFrom.ts";
import { takenTwice } from "#ui/schema/takenTwice.ts";
import { itemsIn, valuesIn } from "#ui/schema/valuesIn.ts";
import { isTyped, nothingIn, type Place, settle, type Walk } from "#ui/schema/walk.ts";
import { valueFor } from "#ui/state/recordIn.ts";

// A row that was kept before a deploy may lack a field that the schema asks for since.
function lacks({ row }: RowsPlan, held: unknown): boolean {
	const values = valuesIn(held) ?? {};
	return fieldsIn(row, held).some(([name, { optional }]) => !(optional || name in values));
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
		wrong[within(plan, drafts, path, at === "" ? [] : at.split("."))] = result && "wrong" in result ? result.wrong : words;
	}
}

// Nobody has to say something for a key that the page names. What nobody wrote, or somebody emptied, is not in the table. An empty list may be an
// answer, so it stays where the table had one and the schema takes it.
function saysNothing({ drafts }: Walk, row: string, mayGo: boolean): boolean {
	const draft = drafts[`${row}.value`];
	return typeof draft === "string" ? draft.trim() === "" : mayGo && isRows(draft) && rowsIn(draft).length === 0;
}

function standingRows(walk: Walk, plan: Common & RowsPlan, place: Place): readonly RowDraft[] {
	const { from, path } = place;
	const held = walk.typed[path];
	const edited = isTyped(walk, path, plan) && isRows(held) ? held : undefined;
	const rows = edited && plan.table && !walk.isPart ? mergedRows(edited, itemsIn(from), walk.typed, path) : edited;
	const keys = walk.entries.get(path);
	if (keys === undefined) {
		return rows ?? rowsFrom(walk, plan, place);
	}
	const before = rows?.flatMap((row) => row.from ?? []);
	return entryRows(
		before === undefined ? itemsIn(from) : withUnnamed(before, keys, itemsIn(from)),
		keys,
		defaultsAt(plan.table?.named ?? plan.row, ""),
	);
}

type ReadRow = (walk: Walk, row: Plan, place: Place) => unknown;

interface Standing {
	readonly isTouched: (row: string) => boolean;
	readonly readRow: ReadRow;
}

function readOne(walk: Walk, plan: Common & RowsPlan, { home, path }: Place, row: RowDraft, { isTouched, readRow }: Standing): unknown {
	const key = keyOf(row);
	const kind = rowPlan(plan, key);
	const before = valueFor(kind, row.from);
	const isNew = row.from === undefined;
	const isHers = isTouched(key);
	const isNamed = walk.entries.has(path);
	const wrong: Record<string, string> = {};
	const value = readRow({ ...walk, defaults: row.start ?? walk.defaults, isPart: true, wrong }, kind, {
		from: before,
		home: row.start === undefined ? `${home}[${isNew ? key : ""}]` : "",
		path: `${path}.${key}`,
	});
	const mayGo = isNew || valuesIn(value)?.value === undefined;
	if (isNamed && (isHers ? saysNothing(walk, `${path}.${key}`, mayGo) : isNew)) {
		return valuesIn(before)?.value === "" ? before : { key: keyIn(value) };
	}
	Object.assign(walk.wrong, wrong);
	return isHers || isNew || lacks(plan, before) ? value : before;
}

function readStanding(walk: Walk, plan: Common & RowsPlan, place: Place, readRow: ReadRow): unknown {
	const { from, path } = place;
	const rows = standingRows(walk, plan, place);
	walk.drafts[path] = rows;
	const touched = touchedIn(walk.typed, path);
	const already = Object.keys(walk.wrong).length;
	const values = rowsIn(rows).map((row) => readOne(walk, plan, place, row, { isTouched: (key) => touched.has(key), readRow }));
	for (const [at, words] of takenTwice(plan, values)) {
		const row = rowsIn(rows)[at];
		walk.wrong[`${path}.${row && keyOf(row)}${plan.table ? ".key" : ""}`] = words;
	}
	if (!isTyped(walk, path, plan) && touched.size === 0 && (from !== undefined || plan.nullable || plan.optional)) {
		return from === undefined ? nothingIn(plan, from) : from;
	}
	if (values.length === 0 || (walk.entries.has(path) && values.every((each) => valuesIn(each)?.value === undefined))) {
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
