import type { View } from "effect/ui";
import { Checkbox } from "@shivaedev/kit/Checkbox.ts";
import { Group as FieldGroup } from "@shivaedev/kit/Group.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { choiceField } from "#ui/draw/choiceField.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { type Controls, isCaseView, openIn, wordFor } from "#ui/draw/given.ts";
import type { Pieces } from "#ui/draw/pieces.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { errorAt, inside } from "#ui/draw/words.ts";
import { THERE } from "#ui/schema/caseIn.ts";
import type { CasesPlan, Common, Group, Values } from "#ui/schema/Plan.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";

export type FieldsView = (fields: Controls, ui: Pieces<Values>) => View.Children<ViewMessage, never> | View.Content<ViewMessage> | null;
type PartOf = (drawing: Drawing, group: Group, path: string) => readonly [Controls, Pieces<Values>];

export function isFieldsView(given: unknown): given is FieldsView {
	return typeof given === "function";
}

export function caseField(drawing: Drawing, drawable: Drawable, plan: CasesPlan & Common, given: unknown, partOf: PartOf): View.Content<ViewMessage> {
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
			[...openIn(plan, words), ...plan.cases.keys()].map((tag) => [tag, wordFor(words, tag)]),
		),
		fields !== undefined && isCaseView(view) ? view[1](...partOf(drawing, fields, path)) : null,
		error !== undefined && h.p.class("kit-error").children(error),
	);
}
