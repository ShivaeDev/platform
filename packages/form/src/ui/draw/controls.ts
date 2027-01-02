import type { View } from "effect/ui";
import { Checkbox } from "@shivaedev/kit/Checkbox.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { choiceField } from "#ui/draw/choiceField.ts";
import type { Drawable, Drawing, Options } from "#ui/draw/Drawing.ts";
import { daysField } from "#ui/draw/daysField.ts";
import { type Controls, givenTo, isCaseView, wordFor } from "#ui/draw/given.ts";
import { listField, momentField } from "#ui/draw/groupFields.ts";
import { type OwnControl, ownField } from "#ui/draw/ownField.ts";
import { secretField } from "#ui/draw/secretField.ts";
import { type ColumnsView, sheetField } from "#ui/draw/sheetField.ts";
import { textField } from "#ui/draw/textField.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { errorAt, wordsOf } from "#ui/draw/words.ts";
import type { CasesPlan, Common, Group, Plan, Values } from "#ui/schema/Plan.ts";
import { typedAs } from "#ui/schema/typedAs.ts";

function caseField(drawing: Drawing, drawable: Drawable, plan: CasesPlan & Common, words: Values): View.Content<ViewMessage> {
	const { drawn, form, h } = drawing;
	const { label, path } = drawable;
	const at = `${path}.${plan.tag}`;
	const chosen = String(form.draftAt(at));
	const fields = plan.cases.get(chosen);
	const view = words[chosen];
	const error = errorAt(drawing, path);
	drawn.names.set(at, label);
	return Stack(h).children(
		choiceField(
			drawing,
			{ ...drawable, path: at },
			[...(plan.nullable ? [null] : []), ...plan.cases.keys()].map((tag) => [tag, wordFor(words, tag)]),
		),
		fields !== undefined && isCaseView(view)
			? view[1](controls({ ...drawing, scope: { group: fields, prefix: `${path}.` } }, fields, `${path}.`))
			: null,
		error !== undefined && h.p.class("kit-error").children(error),
	);
}

// The control that a field's schema asks for.
function implied(drawing: Drawing, drawable: Drawable, words: Values): View.Content<ViewMessage> | null {
	const { form, h } = drawing;
	const { label, options, path, plan } = drawable;
	switch (plan.kind) {
		case "secret":
			return secretField(drawing, drawable, plan);
		case "text":
			return options.today === undefined ? textField(drawing, drawable, plan) : daysField(drawing, drawable, options.today);
		case "days":
			return daysField(drawing, drawable, options.today ?? "");
		case "choice":
		case "many": {
			const open = plan.kind === "choice" && (plan.nullable || plan.optional) ? [null] : [];
			return choiceField(
				drawing,
				drawable,
				[...open, ...plan.choices].map((value) => [value, wordFor(words, value)]),
			);
		}
		case "cases":
			return caseField(drawing, drawable, plan, words);
		case "flag": {
			const said = wordsOf(drawing, drawable);
			return form.flag(Checkbox(h, label, { error: said.error, hint: said.hint, quiet: said.quiet }), path, options.sets);
		}
		case "list":
			return listField(drawing, drawable, plan);
		case "moment":
			return momentField(drawing, drawable);
		default:
			return null;
	}
}

// Every field of a struct as the app's view gets it: a function that draws it, with its `value` and with `draw` for a control of the app's own.
export function controls(drawing: Drawing, group: Group, prefix = ""): Controls {
	const { drawn, form, scope } = drawing;
	function inScope({ sets, ...options }: Options): Options {
		return sets === undefined ? options : { ...options, sets: (value) => typedAs(scope.group, sets(value), scope.prefix) };
	}
	function field(path: string, plan: Plan) {
		function draws(label: string, given?: unknown, more?: unknown) {
			const { offered, options, words } = givenTo(plan, given, more);
			const drawable = { label, options: inScope(options), path, plan };
			drawn.names.set(path, label);
			if (options.money !== undefined) {
				drawn.moneys.set(path, options.money);
			}
			return offered === undefined ? implied(drawing, drawable, words) : choiceField(drawing, drawable, offered);
		}
		function draw(label: string, control: OwnControl, options: Options = {}) {
			drawn.names.set(path, label);
			return ownField(drawing, { label, options, path, plan }, control);
		}
		function fromFile(label: string, columns: ColumnsView, options: Options = {}) {
			drawn.names.set(path, label);
			return "ast" in plan ? sheetField(drawing, { label, options, path, plan }, plan, columns) : null;
		}
		return Object.assign(draws, { draw, fromFile, theirs: form.theirsAt(path), value: form.valueAt(path) });
	}
	return Object.fromEntries(
		group.map(([name, plan]) => {
			const path = prefix + name;
			return [name, plan.kind === "group" ? controls(drawing, plan.fields, `${path}.`) : field(path, plan)];
		}),
	);
}
