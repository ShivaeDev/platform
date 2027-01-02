import { Group as FieldGroup } from "@shivaedev/kit/Group.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { typedOrFromFile } from "#adapters/typedOrFromFile.ts";
import { caseField, type FieldsView, isFieldsView } from "#ui/draw/caseField.ts";
import { choiceField } from "#ui/draw/choiceField.ts";
import type { Drawable, Drawing, Options } from "#ui/draw/Drawing.ts";
import { eachKey } from "#ui/draw/eachKey.ts";
import { type Controls, givenTo } from "#ui/draw/given.ts";
import { impliedField } from "#ui/draw/impliedField.ts";
import { type OwnControl, ownField } from "#ui/draw/ownField.ts";
import { type Pieces, pieces } from "#ui/draw/pieces.ts";
import { type Rows, rowsField } from "#ui/draw/rowsField.ts";
import { type ColumnsView, sheetField } from "#ui/draw/sheetField.ts";
import { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { errorAt, inSentence, inside } from "#ui/draw/words.ts";
import type { Common, Group, Plan, RowsPlan, Values } from "#ui/schema/Plan.ts";
import { outward } from "#ui/schema/records.ts";
import { markedRows } from "#ui/schema/takenAmong.ts";
import { typedAs } from "#ui/schema/typedAs.ts";
import { itemsIn } from "#ui/schema/valuesIn.ts";

function partOf(drawing: Drawing, group: Group, path: string): readonly [Controls, Pieces<Values>] {
	const prefix = `${path}.`;
	const scoped = { ...drawing, scope: { group, prefix } };
	return [
		controls(scoped, group, prefix),
		pieces(scoped, (values) => ViewMessage.Filled({ fill: () => typedAs(group, values, prefix, drawing.drawn.entries) })),
	];
}

function rowsOf(drawing: Drawing, drawable: Drawable, plan: Common & RowsPlan, one: unknown, given: unknown) {
	const { path: list } = drawable;
	const rows: Rows = { one: String(one), plan };
	const marked = plan.unique.length === 0 ? undefined : markedRows(plan, itemsIn(drawing.form.valueAt(list, plan)));
	return rowsField(drawing, drawable, rows, (each, path, own) => {
		const inRow = { ...each, list: { at: path, marked, own, path: list } };
		const { row } = plan;
		if (row.kind === "cases") {
			return caseField(inRow, { label: `Kind of ${inSentence(rows.one)}`, options: { label: "hidden" }, path, plan: row }, row, given, partOf);
		}
		return isFieldsView(given) ? given(...partOf(inRow, row.fields, path)) : null;
	});
}

// Every field of a struct as the app's view gets it: a function that draws it, with its `value` and with `draw` for a control of the app's own.
export function controls(drawing: Drawing, group: Group, prefix = ""): Controls {
	const { drawn, form, h, scope } = drawing;
	function names(path: string, label: string) {
		drawn.names.set(path, inside(drawing, label));
	}
	function drawOf(path: string, plan: Plan) {
		return (label: string, control: OwnControl, options: Options = {}) => {
			names(path, label);
			return ownField(drawing, { label, options, path, plan }, control);
		};
	}
	function readsOf(path: string, plan: Plan) {
		return {
			theirs: { get: () => outward(plan, form.theirsAt(path)) },
			value: { get: () => outward(plan, form.valueAt(path, plan)) },
		};
	}
	function inScope({ sets, ...options }: Options): Options {
		return sets === undefined ? options : { ...options, sets: (value) => typedAs(scope.group, sets(value), scope.prefix, drawn.entries) };
	}
	function field(path: string, plan: Plan) {
		function draws(label: string, given?: unknown, more?: unknown, last: Options = {}) {
			if (plan.kind === "rows") {
				typedOrFromFile(path, drawn.files.has(path));
				names(path, label);
				return rowsOf(drawing, { label, options: last, path, plan }, plan, given, more);
			}
			const { offered, options, words } = givenTo(plan, given, more);
			const drawable = { label, options: inScope(options), path, plan };
			names(path, label);
			if (plan.kind === "cases") {
				return caseField(drawing, drawable, plan, given, partOf);
			}
			return offered === undefined ? impliedField(drawing, drawable, words) : choiceField(drawing, drawable, offered);
		}
		function fromFile(label: string, columns: ColumnsView, options: Options = {}) {
			typedOrFromFile(path, drawn.rows.has(path));
			drawn.names.set(path, label);
			return "ast" in plan ? sheetField(drawing, { label, options, path, plan }, plan, columns) : null;
		}
		function add(adds: readonly unknown[]) {
			return ViewMessage.Filled({ fill: { adds, path } });
		}
		// Most views read few of these, and a list of many rows is drawn again for each letter.
		return Object.defineProperties(
			Object.assign(draws, { add, draw: drawOf(path, plan), each: eachKey(drawing, path, plan, controls), fromFile }),
			readsOf(path, plan),
		);
	}
	function grouped(path: string, plan: Plan, fields: Group) {
		function draws(label: string, view: FieldsView, look: Options = {}) {
			const { hint, label: shown } = look;
			const row = inside(drawing, label);
			drawn.names.set(path, row);
			drawn.rows.add(path);
			return FieldGroup(h, label, { error: errorAt(drawing, path), hint, label: shown, quiet: true }, () =>
				Stack(h)
					.class("kit-form-part")
					.children(view(...partOf({ ...drawing, row }, fields, path))),
			);
		}
		const fieldsOf = Object.entries(controls(drawing, fields, `${path}.`)).map(([name, value]) => [name, { enumerable: true, value }] as const);
		return Object.defineProperties(Object.assign(draws, { draw: drawOf(path, plan), each: eachKey(drawing, path, plan, controls) }), {
			...readsOf(path, plan),
			...Object.fromEntries(fieldsOf),
		});
	}
	return Object.fromEntries(
		group.map(([name, plan]) => {
			const path = prefix + name;
			return [name, plan.kind === "group" ? grouped(path, plan, plan.fields) : field(path, plan)];
		}),
	);
}
