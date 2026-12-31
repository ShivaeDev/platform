import type { Component, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Dialog as HeadlessDialog } from "effect/ui/kit";
import { XIcon } from "@shivaedev/icon/XIcon.ts";
import { Button } from "#Button.ts";
import { LinkFollowed } from "#LinkFollowed.ts";

export interface PanelOptions<M, C> {
	// While it saves, nothing closes the panel, so its answer finds the person where they were.
	readonly busy?: boolean | undefined;
	readonly children: () => C;
	readonly class?: string | undefined;
	readonly closeLabel?: string | undefined;
	readonly description?: string | undefined;
	readonly key?: string | undefined;
	readonly onClose: M;
	readonly open: boolean;
	readonly title: string;
}

export type PanelParts = Pick<
	Component.Headless.Parts<typeof HeadlessDialog>,
	"backdrop" | "close" | "description" | "popup" | "portal" | "title" | "viewport"
>;

export function panelHeader<M>(
	h: Html.H<M>,
	parts: PanelParts,
	{ description, title }: { readonly description?: string | undefined; readonly title: string },
) {
	return h.header
		.class("kit-popup-header")
		.children(
			parts.title(h.h2.class("kit-popup-title")).children(title),
			description !== undefined && parts.description(h.p.class("kit-popup-words")).children(description),
		);
}

export function panelFrame<M, const C extends View.Children<M>>(
	h: Html.H<M>,
	parts: PanelParts,
	{ children, class: own, look }: { readonly children: () => C; readonly class?: string | undefined; readonly look: string },
) {
	const drawn = parts
		.portal(h.div)
		?.children(
			parts.backdrop(h.div.class("kit-backdrop")),
			parts.viewport(h.div.class(`kit-viewport ${look}`)).children(parts.popup(h.div.class("kit-popup", own)).children(...children())),
		);
	// A view returns one element, also while nothing is open.
	return h.div.style({ display: "contents" }).children(drawn);
}

export function closablePanel<M, const C extends View.Children<M>>(
	h: Html.H<M>,
	parts: PanelParts,
	{ busy = false, children, closeLabel = "Close", ...options }: PanelOptions<M, C> & { readonly look: string },
) {
	const close = Button(h, { size: options.look === "kit-dialog" ? "sm" : "default", variant: "ghost" })
		.class("kit-popup-close")
		.attr("aria-label", closeLabel)
		.attr("aria-disabled", busy ? "true" : undefined);
	return panelFrame(h, parts, {
		...options,
		children: () =>
			[
				panelHeader(h, parts, options),
				...children(),
				parts.close(close).children(XIcon(h)),
				LinkFollowed(h, { onEmit: { Followed: () => (busy ? undefined : options.onClose) } }),
			] as const,
	});
}
