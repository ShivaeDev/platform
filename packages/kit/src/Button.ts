import type { Html } from "effect/ui/html";
import { type ButtonLook, buttonLook } from "#buttonLook.ts";
import type { Icon } from "#Icon.ts";
import type { AsksFirst, Pressing } from "#pressing/Pressing.ts";
import { pressedButton } from "#pressing/pressedButton.ts";

export type ButtonOptions<M, A, R> = ButtonLook &
	Pressing<M, A, R> &
	(AsksFirst | { readonly runs?: never } | { readonly variant?: Exclude<ButtonLook["variant"], "destructive"> }) & {
		readonly icon?: Icon | false | null | undefined;
	};

// Sends a form only where the page chains `.attr("type", "submit")`.
export function Button<M, A = never, R = never>(h: Html.H<M>, words: string, options: ButtonOptions<M, A, R> = {}) {
	const { icon, size, variant, ...press } = options;
	const button = h.button
		.class("kit-button")
		.attrs(buttonLook({ size, variant }))
		.children(icon ? icon(h) : undefined, words);
	return pressedButton(h, button, press, { words });
}
