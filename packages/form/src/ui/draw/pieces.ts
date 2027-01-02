import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import type { ButtonLook } from "@shivaedev/kit/buttonLook.ts";
import type { Days } from "@shivaedev/kit/calendar/Day.ts";
import type { Icon } from "@shivaedev/kit/Icon.ts";
import { IconButton } from "@shivaedev/kit/IconButton.ts";
import { Row } from "@shivaedev/kit/Row.ts";
import type { Drawing } from "#ui/draw/Drawing.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import type { Values } from "#ui/schema/Plan.ts";
import type { IsAny } from "#ui/types/IsAny.ts";
import type { Always, Itself, Left, Shows } from "#ui/types/Shows.ts";

function rowOf(h: Drawing["h"]) {
	function row<const C extends View.Children<never>>(...children: C): View.BuilderRef<never, Shows<Extract<Always<C>, string>> | Left<C[number]>>;
	function row(...children: View.Children<never>): View.BuilderRef<ViewMessage, unknown> {
		return Row(h).children(children);
	}
	return row;
}

type SaveLook = ButtonLook & ({ readonly icon: Icon; readonly label: "hidden" } | { readonly icon?: Icon; readonly label?: never });

type HasDays<TFills> = { [K in keyof TFills]-?: IsAny<TFills[K]> extends true ? never : Extract<TFills[K], Days> }[keyof TFills];
type WordsFor<TFills> = [HasDays<TFills>] extends [never]
	? string
	: 'Days are picked in two presses, so the person says when to save: write save("Save")';

export interface Pieces<TFills, M = never> {
	// Saves whenever the person is done with a field, and says how that went. Such a form has no `save`.
	readonly autosave: (...words: string extends WordsFor<TFills> ? [words?: string] : [WordsFor<TFills>]) => View.BuilderRef<M, Shows<Itself>>;
	readonly dirty: boolean;
	readonly h: Html.H<M>;
	readonly readOnly: boolean;
	readonly row: ReturnType<typeof rowOf>;
	readonly save: (words: string, look?: SaveLook) => Html.Element<M, never, Html.EventsOf<"button">, HTMLButtonElement, "button">;
	readonly set: (values: TFills) => M;
}

function saveButton(h: Drawing["h"], words: string, { icon, label, ...look }: SaveLook = {}) {
	return icon !== undefined && label === "hidden" ? IconButton(h, words, { variant: "default", ...look, icon }) : Button(h, words, { ...look, icon });
}

// An app's view sends no messages of its own, so what `set` returns is a message that its types can't name.
export function pieces(drawing: Drawing, set: (values: Values) => ViewMessage): Pieces<Values>;
export function pieces({ drawn, form, h, readOnly }: Drawing, set: (values: Values) => ViewMessage): Pieces<Values, ViewMessage> {
	return {
		autosave: (words = "Saves by itself") => {
			if (readOnly) {
				return h.p.attr("hidden", "");
			}
			drawn.savesItself = true;
			if (form.failed && !form.saving) {
				return Row(h).children(h.p.class("kit-error").children("Not saved."), form.save(Button(h, "Try again", { size: "sm", variant: "outline" })));
			}
			const state = form.dirty ? "Not saved yet" : words;
			return h.p.class("kit-hint").children(form.saving ? "Saving…" : state);
		},
		dirty: form.dirty,
		h,
		readOnly,
		row: rowOf(h),
		save: (words, look) => form.save(saveButton(h, words, look)).attr("hidden", readOnly ? "" : undefined),
		set,
	};
}
