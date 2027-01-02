import type { View } from "effect/ui";
import { Checkbox } from "@shivaedev/kit/Checkbox.ts";
import { Group as FieldGroup } from "@shivaedev/kit/Group.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { choiceField } from "#ui/draw/choiceField.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { isCaseView, wordFor } from "#ui/draw/given.ts";
import type { Part } from "#ui/draw/Part.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { errorAt, inside } from "#ui/draw/words.ts";
import { THERE } from "#ui/schema/caseIn.ts";
import type { CasesPlan, Common, Group } from "#ui/schema/Plan.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";

// A part that may be missing is a box to tick, with its fields below.
function partThere(drawing: Drawing, { label, options: { hint }, path }: Drawable, at: string, show: ((row: string) => ReturnType<Part>) | null) {
	const { form, h } = drawing;
	const box = Checkbox(h, label, { error: errorAt(drawing, path), hint, quiet: true });
	return Stack(h).children(
		form.flag(box, at).attr("aria-expanded", show === null ? "false" : "true"),
		show
			&& FieldGroup(h, label, { label: "hidden" }, () =>
				Stack(h)
					.class("kit-form-part")
					.children(show(inside(drawing, label))),
			),
	);
}

export function caseField(
	drawing: Drawing,
	drawable: Drawable,
	{ cases, nullable, optional, tag, titles }: CasesPlan & Common,
	given: unknown,
	part: Part,
): View.Content<ViewMessage> {
	const { drawn, form, h } = drawing;
	const { label, path } = drawable;
	const at = `${path}.${tag}`;
	const chosen = String(form.draftAt(at));
	const fields: Group | undefined = cases.get(chosen);
	drawn.names.set(at, inside(drawing, label));
	if (tag === THERE) {
		return partThere(drawing, drawable, at, fields === undefined ? null : (row) => part({ ...drawing, row }, fields, path, given));
	}
	const words = valuesIn(given) ?? {};
	const view = words[chosen];
	const error = errorAt(drawing, path);
	const tags = [...(nullable || optional ? [null] : []), ...cases.keys()];
	return Stack(h).children(
		choiceField(
			drawing,
			{ ...drawable, path: at },
			tags.map((each) => [each, wordFor(words, each, titles)]),
		),
		fields === undefined ? null : part(drawing, fields, path, isCaseView(view) ? view[1] : undefined),
		error !== undefined && h.p.class("kit-error").children(error),
	);
}
