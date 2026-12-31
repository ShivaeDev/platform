import type { View } from "effect/ui";
import { Field } from "@shivaedev/kit/Field.ts";
import type { FieldAttributes } from "@shivaedev/kit/fieldNotes.ts";
import { Group } from "@shivaedev/kit/Group.ts";
import { draftOf } from "#ui/draw/choiceField.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { titled, wordsOf } from "#ui/draw/words.ts";
import type { TextPlan } from "#ui/schema/Plan.ts";

export interface OwnControl {
	readonly input: (box: View.PartTarget<"input" | "textarea">) => View.Content<ViewMessage>;
	readonly pick: (option: View.ContainerBuilder<ViewMessage>, value: unknown, word: string) => View.ContainerBuilder<ViewMessage>;
	readonly value: unknown;
}

export type DrawsControl = (control: OwnControl) => View.Content<ViewMessage>;

const UNREAD: TextPlan = { attrs: {}, kind: "text", long: false, read: (value) => ({ value }), unit: undefined };

// A control that the app draws. The form still brings its label, its error and what connects them.
export function ownField(drawing: Drawing, drawable: Drawable, draws: DrawsControl) {
	const { form, h } = drawing;
	const { path, plan } = drawable;
	const label = titled(drawable);
	const words = wordsOf(drawing, drawable);
	let picking = false;
	function drawnBy(attributes: FieldAttributes) {
		return draws({
			input: (box) => {
				const field = { path, plan: "attrs" in plan ? plan : { ...UNREAD, nullable: plan.nullable } };
				return form.input(box, field).attrs(attributes);
			},
			pick: (option, value, word) => {
				picking = true;
				const box = h.input.class("kit-hidden").attrs({ "aria-label": word, name: path, type: "radio" });
				return option.children(form.option(box, { path, value: draftOf(plan, value) }));
			},
			value: form.valueAt(path),
		});
	}
	// Only what the app draws tells whether somebody types into it or picks one of several.
	const field = Field(h, label, words, drawnBy);
	const required = plan.start === undefined && !plan.nullable && !plan.optional;
	return picking ? Group(h, label, { ...words, one: true, required }, drawnBy) : field;
}
