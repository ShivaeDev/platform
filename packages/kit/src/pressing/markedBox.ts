import type { Html } from "effect/ui/html";
import { trusted } from "#adapters/trusted.ts";
import { type FieldNotes, fieldNotes } from "#fieldNotes.ts";
import type { Icon } from "#Icon.ts";
import type { MenuItem } from "#menu/rowsOf.ts";
import { idOf } from "#naming/idOf.ts";
import type { Turning } from "#pressing/Pressing.ts";
import { pressed } from "#pressing/pressed.ts";
import type { Unless } from "#pressing/pressedButton.ts";
import type { Settled } from "#pressing/Settled.ts";

export type BoxOptions<M, A, R> = FieldNotes & Turning<M, A, R> & { readonly icon?: Icon | false | null | undefined };

export type MarkedBox<M, R, A = never> = Html.VoidElement<
	M,
	Settled<R>,
	NoInfer<Unless<A, Html.EventsOf<"input">, "change">>,
	HTMLInputElement,
	"input"
> &
	MenuItem;

function payload(checked: boolean): Html.InputPayload {
	return { checked, composing: false, files: [], inputType: "", selectionEnd: null, selectionStart: null, value: "on" };
}

// The words beside a box are its label, so what a field says about it, and why it is off, stands below both.
export function markedBox<M, A, R>(
	h: Html.H<M>,
	words: string,
	{ error, hint, icon, ...press }: BoxOptions<M, A, R>,
	look: "kit-checkbox" | "kit-switch",
): MarkedBox<M, R, A> {
	const drawn = h.input
		.class(look)
		.attrs({ role: look === "kit-switch" ? "switch" : undefined, type: "checkbox" })
		.forward((element) => {
			const why = typeof press.disabled === "string" ? press.disabled : undefined;
			const below = [hint, why].filter((said) => said !== undefined).join(" ");
			const notes = fieldNotes(h, idOf(h, "box", words), { error, hint: below });
			return pressed(h, press, {
				checked: element.elementProps.checked === true,
				draw: ({ attributes, handler, wants }) => {
					const box = element.attrs({ ...notes.attributes, ...attributes });
					const shown = wants === undefined ? box : box.checked(wants);
					// The box changes before anybody hears of it, so one that is off has to be held back.
					const held = attributes["aria-disabled"] === "true" ? shown.on("click", () => undefined, { preventDefault: "always" }) : shown;
					const line = h.label
						.class("kit-check")
						.children(handler === undefined ? held : held.on("change", handler), h.span(icon ? icon(h) : undefined, words));
					return notes.drawn.length === 0 ? line : h.div.class("kit-field").children(line, notes.drawn);
				},
				element,
				handler: element.handlers.change,
				payload,
				wanted: ({ checked }) => checked,
				words,
			});
		});
	return trusted<MarkedBox<M, R, A>>(drawn);
}
