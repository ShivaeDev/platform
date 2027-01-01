import type { Html } from "effect/ui/html";
import type { ButtonLinkOptions } from "#ButtonLink.ts";
import { buttonLook } from "#buttonLook.ts";
import type { Icon } from "#Icon.ts";

export type IconLinkOptions = ButtonLinkOptions & { readonly icon: Icon };

// Its words are what a screen reader says, and what a mouse that rests on it brings up.
export function IconLink<M>(h: Html.H<M>, words: string, { href, icon, size, variant = "ghost" }: IconLinkOptions) {
	return h.a
		.class("kit-button kit-icon-button")
		.attrs({ "aria-label": words, href, title: words, ...buttonLook({ size, variant }) })
		.children(icon(h));
}
