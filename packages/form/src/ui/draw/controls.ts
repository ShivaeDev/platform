import { Predicate } from "effect";
import type { View } from "effect/ui";
import { Checkbox } from "@shivaedev/kit/Checkbox.ts";
import { Group as FieldGroup } from "@shivaedev/kit/Group.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { typedOrFromFile } from "#adapters/typedOrFromFile.ts";
import { choiceField } from "#ui/draw/choiceField.ts";
import type { Drawable, Drawing, Options } from "#ui/draw/Drawing.ts";
import { type Controls, givenTo, isCaseView, wordFor } from "#ui/draw/given.ts";
import { impliedField } from "#ui/draw/impliedField.ts";
import { type OwnControl, ownField } from "#ui/draw/ownField.ts";
import { type Pieces, pieces } from "#ui/draw/pieces.ts";
import { type Rows, rowsField } from "#ui/draw/rowsField.ts";
import { type ColumnsView, sheetField } from "#ui/draw/sheetField.ts";
import { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { errorAt, inSentence, inside } from "#ui/draw/words.ts";
import { THERE } from "#ui/schema/caseIn.ts";
import type { CasesPlan, Common, Group, Plan, Values } from "#ui/schema/Plan.ts";
import { typedAs } from "#ui/schema/typedAs.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";

type FieldsView = (fields: Controls, ui: Pieces<Values>) => View.Children<ViewMessage, never> | View.Content<ViewMessage> | null;

function isFieldsView(given: unknown): given is FieldsView {
	return Predicate.isFunction(given);
}

function partOf(drawing: Drawing, group: Group, path: string): readonly [Controls, Pieces<Values>] {
	const prefix = `${path}.`;
	const scoped = { ...drawing, scope: { group, prefix } };
	return [controls(scoped, group, prefix), pieces(scoped, (values) => ViewMessage.Filled({ fill: () => typedAs(group, values, prefix) }))];
}

function rowsOf(drawing: Drawing, drawable: Drawable, rows: Rows, given: unknown) {
	const { plan } = rows;
	return rowsField(drawing, drawable, rows, (inRow, path) => {
		const { row } = plan;
		if (row.kind === "cases") {
			return caseField(inRow, { label: `Kind of ${inSentence(rows.one)}`, options: { label: "hidden" }, path, plan: row }, row, given);
		}
		return isFieldsView(given) ? given(...partOf(inRow, row.fields, path)) : null;
	});
}

function caseField(drawing: Drawing, drawable: Drawable, plan: CasesPlan & Common, given: unknown): View.Content<ViewMessage> {
	const { drawn, form, h } = drawing;
	const { label, options, path } = drawable;
	const at = `${path}.${plan.tag}`;
	const words = valuesIn(given) ?? {};
	const chosen = String(form.draftAt(at));
	const fields = plan.cases.get(chosen);
	const view = words[chosen];
	const error = errorAt(drawing, path);
	drawn.names.set(at, inside(drawing, label));
	if (plan.tag === THERE) {
		const { hint } = options;
		return Stack(h).children(
			form.flag(Checkbox(h, label, { error, hint, quiet: true }), at).attr("aria-expanded", fields === undefined ? "false" : "true"),
			fields !== undefined && isFieldsView(given)
				? FieldGroup(h, label, { label: "hidden" }, () =>
						Stack(h)
							.class("kit-form-part")
							.children(given(...partOf({ ...drawing, row: inside(drawing, label) }, fields, path))),
					)
				: null,
		);
	}
	return Stack(h).children(
		choiceField(
			drawing,
			{ ...drawable, path: at },
			[...(plan.nullable || plan.optional ? [null] : []), ...plan.cases.keys()].map((tag) => [tag, wordFor(words, tag)]),
		),
		fields !== undefined && isCaseView(view) ? view[1](...partOf(drawing, fields, path)) : null,
		error !== undefined && h.p.class("kit-error").children(error),
	);
}

// Every field of a struct as the app's view gets it: a function that draws it, with its `value` and with `draw` for a control of the app's own.
export function controls(drawing: Drawing, group: Group, prefix = ""): Controls {
	const { drawn, form, h, scope } = drawing;
	function names(path: string, label: string) {
		drawn.names.set(path, inside(drawing, label));
	}
	function inScope({ sets, ...options }: Options): Options {
		return sets === undefined ? options : { ...options, sets: (value) => typedAs(scope.group, sets(value), scope.prefix) };
	}
	function field(path: string, plan: Plan) {
		function draws(label: string, given?: unknown, more?: unknown, last: Options = {}) {
			if (plan.kind === "rows") {
				typedOrFromFile(path, drawn.files.has(path));
				names(path, label);
				return rowsOf(drawing, { label, options: last, path, plan }, { one: String(given), plan }, more);
			}
			const { offered, options, words } = givenTo(plan, given, more);
			const drawable = { label, options: inScope(options), path, plan };
			names(path, label);
			if (options.money !== undefined) {
				drawn.moneys.set(path, options.money);
			}
			if (plan.kind === "cases") {
				return caseField(drawing, drawable, plan, given);
			}
			return offered === undefined ? impliedField(drawing, drawable, words) : choiceField(drawing, drawable, offered);
		}
		function draw(label: string, control: OwnControl, options: Options = {}) {
			names(path, label);
			return ownField(drawing, { label, options, path, plan }, control);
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
		return Object.defineProperties(Object.assign(draws, { add, draw, fromFile }), {
			theirs: { get: () => form.theirsAt(path) },
			value: { get: () => form.valueAt(path, plan) },
		});
	}
	function grouped(path: string, fields: Group) {
		function draws(label: string, view: FieldsView, { hint, label: shown }: Options = {}) {
			const row = inside(drawing, label);
			return FieldGroup(h, label, { hint, label: shown }, () =>
				Stack(h)
					.class("kit-form-part")
					.children(view(...partOf({ ...drawing, row }, fields, path))),
			);
		}
		const fieldsOf = Object.entries(controls(drawing, fields, `${path}.`)).map(([name, value]) => [name, { enumerable: true, value }] as const);
		return Object.defineProperties(draws, Object.fromEntries(fieldsOf));
	}
	return Object.fromEntries(
		group.map(([name, plan]) => {
			const path = prefix + name;
			return [name, plan.kind === "group" ? grouped(path, plan.fields) : field(path, plan)];
		}),
	);
}
