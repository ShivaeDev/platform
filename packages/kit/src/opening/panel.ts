import type { Component, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Drawer } from "effect/ui/kit";
import { XIcon } from "@shivaedev/icon/XIcon.ts";
import { standsAs } from "#adapters/standsAs.ts";
import type { Opening } from "#holding/Drawing.ts";
import { Holder } from "#holding/Holder.ts";
import { LinkFollowed } from "#LinkFollowed.ts";
import { toldDialog } from "#menu/rowsOf.ts";
import { drawnIn, placeIn } from "#naming/drawnIn.ts";
import { idOf } from "#naming/idOf.ts";
import { idsShown } from "#naming/idsShown.ts";
import { nameOf } from "#naming/nameOf.ts";
import { wordsOf } from "#naming/wordsOf.ts";
import { isSaving } from "#opening/isSaving.ts";
import { type Contents, listOf } from "#opening/listOf.ts";
import type { Opener } from "#opening/Opener.ts";
import { type PanelParts, panelFrame, panelHeader } from "#opening/panelFrame.ts";
import { staysOpen } from "#opening/staysOpen.ts";
import { plainButton } from "#plainButton.ts";
import { messageOf } from "#pressing/messageOf.ts";
import type { Said } from "#Said.ts";

type Parts = PanelParts & Pick<Component.Headless.Parts<typeof Drawer>, "content">;

export interface Behavior<M> {
	readonly onClose: (reason: string) => M | undefined;
	readonly onSettled: M | undefined;
	readonly open: boolean;
	readonly view: (parts: Parts) => View.Content<M, unknown>;
}

interface Closing<M> {
	readonly close: M;
	readonly closeAnd: (then: M) => M;
}

export interface Panel<M> {
	readonly behaves: (behavior: Behavior<M>) => View.Child<M, unknown>;
	readonly description: Said;
	readonly draw: (closing: Closing<M>) => Contents<M>;
	readonly look: string;
	readonly title: string;
}

function shown<M>(h: Html.H<M>, id: string, { description, draw, look, title }: Panel<M>, closing: Closing<M>) {
	function children(parts: Parts) {
		const closes = parts.close(plainButton(h, { variant: "ghost" }).class("kit-icon-button kit-popup-close"));
		return [
			panelHeader(h, parts, { description, title }),
			parts.content(h.div.class("kit-popup-content")).children(...listOf<M, Contents<M>>(draw(closing))),
			closes.attr("aria-label", "Close").children(XIcon(h)),
			LinkFollowed(h, { onEmit: { Followed: () => (isSaving(id) ? undefined : closing.close) } }),
		];
	}
	const place = placeIn("panel");
	return (parts: Parts) => drawnIn(place, () => panelFrame(h, parts, { children: () => children(parts), id, look }));
}

// Draws what stands above the page for as long as the page draws it.
export function panelOfPage<M>(h: Html.H<M>, panel: Panel<M>, close: M) {
	const id = idOf(h, "panel", panel.title);
	const child = panel.behaves({
		onClose: (reason) => (staysOpen(id, reason) ? undefined : close),
		onSettled: undefined,
		open: true,
		view: shown(h, id, panel, { close, closeAnd: (then) => then }),
	});
	return standsAs(h, child, nameOf(h, { about: "", kind: "shown", said: "", words: panel.title }));
}

// Draws the button that opens it, and nobody has to remember that it is open.
export function panelOfButton<M>(h: Html.H<M>, panel: Panel<M>, button: Opener<M>) {
	const { behaves, draw, title } = panel;
	const id = idOf(h, "panel", title);
	return button.forward((opener) => {
		const inside = idsShown<M>((close) => draw({ close, closeAnd: (then) => then }));
		function opens({ open, tell }: Opening) {
			const close = tell({ _tag: "Shut" });
			return behaves({
				onClose: (reason) => (staysOpen(id, reason) ? undefined : close),
				onSettled: open ? undefined : tell({ _tag: "Settled" }),
				open,
				view: shown(h, id, panel, { close, closeAnd: (then) => tell({ _tag: "Shut", sends: then }) }),
			});
		}
		if (toldDialog(opener, { inside, opens })) {
			return h.span;
		}
		const name = nameOf(h, { about: button.elementKey ?? "", inside, kind: "panel", said: wordsOf(opener), words: title });
		return Holder<M, unknown>(h, name, {
			control: ({ open, tell }) =>
				opener
					.attrs({ "aria-expanded": `${open}`, "aria-haspopup": "dialog" })
					.on("click", (event) => tell({ _tag: "Opened", sends: messageOf(opener.handlers.click, event) })),
			panel: opens,
		});
	});
}
