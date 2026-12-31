import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import { Row } from "@shivaedev/kit/Row.ts";
import type { Drawing } from "#ui/draw/Drawing.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import type { Values } from "#ui/schema/Plan.ts";
import type { Always, Left, Shows } from "#ui/types/Shows.ts";

function rowOf(h: Drawing["h"]) {
	function row<const C extends View.Children<never>>(...children: C): View.BuilderRef<never, Shows<Extract<Always<C>, string>> | Left<C[number]>>;
	function row(...children: View.Children<never>): View.BuilderRef<ViewMessage, unknown> {
		return Row(h).children(children);
	}
	return row;
}

export interface Pieces<A, TFills, M = never> {
	// Saves whenever the person is done with a field, and says how that went. Such a form has no `save`.
	readonly autosave: (words?: string) => View.BuilderRef<M>;
	readonly button: (label: string, options: { readonly sets: TFills }) => View.BuilderRef<M>;
	readonly dirty: boolean;
	readonly h: Html.H<M>;
	readonly hint: (words: string) => View.BuilderRef<M>;
	readonly row: ReturnType<typeof rowOf>;
	readonly save: (label: string, busy?: string) => View.BuilderRef<M>;
	readonly saved: A | null;
	readonly set: (values: TFills) => M;
}

// An app's view sends no messages of its own, so what `set` returns is a message that its types can't name.
export function pieces(drawing: Drawing, set: (values: Values) => ViewMessage): Pieces<unknown, Values>;
export function pieces({ drawn, form, h }: Drawing, set: (values: Values) => ViewMessage): Pieces<unknown, Values, ViewMessage> {
	return {
		autosave: (words = "Saves by itself") => {
			drawn.savesItself = true;
			if (form.failed && !form.saving) {
				return Row(h).children(h.p.class("kit-error").children("Not saved."), form.save(Button(h, { variant: "link" })).children("Try again"));
			}
			const state = form.dirty ? "Not saved yet" : words;
			return h.p.class("kit-hint").children(form.saving ? "Saving…" : state);
		},
		button: (label, { sets }) =>
			Button(h, { variant: form.shows(sets) ? "default" : "outline" })
				.attr("aria-pressed", `${form.shows(sets)}`)
				.on("click", set(sets))
				.children(label),
		dirty: form.dirty,
		h,
		hint: (words) => h.p.class("kit-hint").children(words),
		row: rowOf(h),
		save: (label, busy = "Saving…") => form.save(Button(h)).children(form.saving ? busy : label),
		saved: form.saved,
		set,
	};
}
