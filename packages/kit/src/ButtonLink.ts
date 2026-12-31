import type { Html } from "effect/ui/html";
import { trusted } from "#adapters/trusted.ts";
import { type ButtonLook, buttonLook } from "#buttonLook.ts";
import type { Icon } from "#Icon.ts";
import { type MenuItem, toldMenu } from "#menu/rowsOf.ts";

export interface ButtonLinkOptions extends ButtonLook {
	readonly href: string;
	readonly icon?: Icon | false | null | undefined;
}

type Link<M> = Html.Element<M, never, Html.EventsOf<"a">, HTMLAnchorElement, "a">;

export function ButtonLink<M>(h: Html.H<M>, words: string, { href, icon, size, variant }: ButtonLinkOptions): Link<M> & MenuItem {
	const drawn = h.a
		.class("kit-button")
		.attrs({ href, ...buttonLook({ size, variant }) })
		.children(icon ? icon(h) : undefined, words)
		.forward((link) => {
			const isMenus = toldMenu(() => ({ content: link.content, destructive: false, href, ids: "", off: false, runs: false, why: undefined, words }));
			return isMenus ? h.span : link;
		});
	return trusted<Link<M> & MenuItem>(drawn);
}
