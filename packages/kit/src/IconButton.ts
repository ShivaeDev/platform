import type { Html } from "effect/ui/html";
import type { ButtonOptions } from "#Button.ts";
import { buttonLook } from "#buttonLook.ts";
import type { Icon } from "#Icon.ts";
import { pressedButton } from "#pressing/pressedButton.ts";

export type IconButtonOptions<M, A, R> = ButtonOptions<M, A, R> & { readonly icon: Icon };

// Its words are what a screen reader says, and what a mouse that rests on it brings up.
export function IconButton<M, A = never, R = never>(h: Html.H<M>, words: string, options: IconButtonOptions<M, A, R>) {
	const { icon, size, variant = "ghost", ...press } = options;
	const button = h.button
		.class("kit-button kit-icon-button")
		.attrs({ "aria-label": words, ...buttonLook({ size, variant }) })
		.children(icon(h));
	return pressedButton(h, button, press, { iconOnly: true, words });
}
