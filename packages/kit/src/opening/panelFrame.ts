import type { Component, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Dialog as HeadlessDialog } from "effect/ui/kit";
import { contents } from "#contents.ts";
import { Leaving } from "#opening/Leaving.ts";
import type { Said } from "#Said.ts";

export type PanelParts = Pick<
	Component.Headless.Parts<typeof HeadlessDialog>,
	"backdrop" | "close" | "description" | "popup" | "portal" | "title" | "viewport"
>;

export interface PanelWords {
	readonly description?: Said;
	readonly title: string;
}

export function panelHeader<M>(h: Html.H<M>, parts: Pick<PanelParts, "description" | "title">, { description, title }: PanelWords) {
	return h.div.class("kit-popup-header").children(
		// The page behind it is out of reach, so its title is the first heading, and a card or a list inside comes below it.
		parts.title(h.h1.class("kit-popup-title")).children(title),
		description && parts.description(h.p.class("kit-popup-words")).children(description),
	);
}

interface Frame<C> {
	readonly children: () => C;
	readonly id?: string | undefined;
	readonly look: string;
}

export function panelFrame<M, const C extends View.Children<M>>(h: Html.H<M>, parts: PanelParts, { children, id, look }: Frame<C>) {
	const drawn = parts
		.portal(h.div.onMount(Leaving()))
		?.children(
			parts.backdrop(h.div.class("kit-backdrop")),
			parts.viewport(h.div.class(`kit-viewport ${look}`).attr("id", id)).children(parts.popup(h.div.class("kit-popup")).children(...children())),
		);
	// A view returns one element, also while nothing is open.
	return contents(h).children(drawn);
}
