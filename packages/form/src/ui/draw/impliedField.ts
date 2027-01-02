import type { View } from "effect/ui";
import { Checkbox } from "@shivaedev/kit/Checkbox.ts";
import { choiceField } from "#ui/draw/choiceField.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { daysField } from "#ui/draw/daysField.ts";
import { openIn, wordFor } from "#ui/draw/given.ts";
import { listField, momentField } from "#ui/draw/groupFields.ts";
import { secretField } from "#ui/draw/secretField.ts";
import { textField } from "#ui/draw/textField.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { wordsOf } from "#ui/draw/words.ts";
import type { Values } from "#ui/schema/Plan.ts";

// The control that a field's schema asks for.
export function impliedField(drawing: Drawing, drawable: Drawable, words: Values): View.Content<ViewMessage> | null {
	const { drawn, form, h } = drawing;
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
			const open = plan.kind === "choice" ? openIn(plan, words) : [];
			return choiceField(
				drawing,
				drawable,
				[...open, ...plan.choices].map((value) => [value, wordFor(words, value)]),
			);
		}
		case "flag": {
			// A box to tick has two states, so "not said" makes it a choice of three.
			if (plan.nullable) {
				return choiceField(
					drawing,
					drawable,
					[true, false, null].map((value) => [value, wordFor(words, value)]),
				);
			}
			drawn.reads.set(path, (ticked) => (ticked === true ? "Yes" : "No"));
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
