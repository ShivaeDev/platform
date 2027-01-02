import { typedOrFromFile } from "#adapters/typedOrFromFile.ts";
import { askedField } from "#ui/draw/askedField.ts";
import { caseField } from "#ui/draw/caseField.ts";
import { choiceField } from "#ui/draw/choiceField.ts";
import type { Drawable, Drawing, Options } from "#ui/draw/Drawing.ts";
import { givenTo, isOptions } from "#ui/draw/given.ts";
import { impliedField } from "#ui/draw/impliedField.ts";
import { type OwnControl, ownField } from "#ui/draw/ownField.ts";
import type { Part } from "#ui/draw/Part.ts";
import { placed } from "#ui/draw/placed.ts";
import { type Rows, rowsField } from "#ui/draw/rowsField.ts";
import { type ColumnsView, sheetField } from "#ui/draw/sheetField.ts";
import { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { inSentence, inside } from "#ui/draw/words.ts";
import type { Plan } from "#ui/schema/Plan.ts";
import { typedAs } from "#ui/schema/typedAs.ts";
import { oneOf, wordsFrom } from "#ui/schema/wordsFrom.ts";

function rowsOf(drawing: Drawing, drawable: Drawable, rows: Rows, given: unknown, part: Part) {
	const { row } = rows.plan;
	return rowsField(drawing, drawable, rows, (inRow, path) =>
		row.kind === "cases"
			? caseField(inRow, { label: `Kind of ${inSentence(rows.one)}`, options: { label: "hidden" }, path, plan: row }, row, given, part)
			: part(inRow, row.fields, path, given),
	);
}

function inScope({ scope }: Drawing, { sets, ...options }: Options): Options {
	return sets === undefined ? options : { ...options, sets: (value) => typedAs(scope.group, sets(value), scope.prefix) };
}

// What the view adds to a field, such as a hint, leaves it the choices of its kind.
function picksFor({ picks }: Drawing, { brand }: Plan, given: unknown) {
	return (given === undefined || isOptions(given)) && brand !== undefined ? picks.get(brand)?.() : undefined;
}

// A box to tick asks by itself: `isHidden` is "Hidden".
function ownWords(name: string, plan: Plan): string {
	const plainly = plan.kind === "flag" ? name.replace(/^is(?=\p{Lu})/u, "") : name;
	return plan.title ?? wordsFrom(plainly, "unit" in plan ? plan.unit : undefined);
}

export function plainField(drawing: Drawing, path: string, name: string, plan: Plan, part: Part) {
	const { drawn, form } = drawing;
	function named(label: string) {
		placed(drawing, path);
		drawn.names.set(path, inside(drawing, label));
	}
	function single(label: string, first: Options, given: unknown, more: unknown) {
		const { from = picksFor(drawing, plan, given), offered, options, words } = givenTo(plan, given, more);
		const all = { ...first, ...options };
		if (all.follows !== undefined && all.follows !== null) {
			drawn.follows.set(path, all.follows);
		}
		const drawable = { label, options: inScope(drawing, all), path, plan };
		if (plan.kind === "cases") {
			return caseField(drawing, drawable, plan, given, part);
		}
		if (from !== undefined) {
			return askedField(drawing, drawable, from);
		}
		return offered === undefined ? impliedField(drawing, drawable, words) : choiceField(drawing, drawable, offered);
	}
	function draws(said?: unknown, given?: unknown, more?: unknown, last: Options = {}) {
		const label = typeof said === "string" ? said : ownWords(name, plan);
		const first = { hint: plan.description, ...(isOptions(said) ? said : {}) };
		named(label);
		if (plan.kind !== "rows") {
			return single(label, first, given, more);
		}
		typedOrFromFile(path, drawn.files.has(path));
		const one = typeof given === "string" ? given : (plan.row.title ?? oneOf(label));
		return rowsOf(drawing, { label, options: { ...first, ...last }, path, plan }, { one, plan }, more, part);
	}
	function draw(label: string, control: OwnControl, options: Options = {}) {
		named(label);
		return ownField(drawing, { label, options, path, plan }, control);
	}
	function fromFile(label: string, columns: ColumnsView, options: Options = {}) {
		placed(drawing, path);
		typedOrFromFile(path, drawn.rows.has(path));
		drawn.names.set(path, label);
		return "ast" in plan ? sheetField(drawing, { label, options, path, plan }, plan, columns) : null;
	}
	function add(adds: readonly unknown[]) {
		return ViewMessage.Filled({ fill: { adds, path } });
	}
	return Object.defineProperties(Object.assign(draws, { add, draw, fromFile }), {
		theirs: { get: () => form.theirsAt(path) },
		value: { get: () => form.valueAt(path, plan) },
	});
}
