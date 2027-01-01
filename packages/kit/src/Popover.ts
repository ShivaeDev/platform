import type { Component, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Popover as HeadlessPopover } from "effect/ui/kit";
import { trusted } from "#adapters/trusted.ts";
import { contents } from "#contents.ts";
import type { Holding } from "#holding/Drawing.ts";
import { Holder } from "#holding/Holder.ts";
import type { Tell } from "#holding/teller.ts";
import { drawnIn, placeIn } from "#naming/drawnIn.ts";
import { idOf } from "#naming/idOf.ts";
import { idsShown } from "#naming/idsShown.ts";
import { nameOf } from "#naming/nameOf.ts";
import { wordsOf } from "#naming/wordsOf.ts";
import { type Contents, listOf } from "#opening/listOf.ts";
import type { Opener } from "#opening/Opener.ts";
import { type PanelWords, panelHeader } from "#opening/panelFrame.ts";
import { staysOpen } from "#opening/staysOpen.ts";
import { keyboardClick } from "#pressing/keyboardClick.ts";
import { messageOf } from "#pressing/messageOf.ts";
import type { Said } from "#Said.ts";

export interface PopoverOptions<B> {
	readonly button: B;
	readonly description?: Said;
}

type CloseAnd<M> = (then: M) => M;
type Parts = Component.Headless.Parts<typeof HeadlessPopover>;

interface Box<M> extends PanelWords {
	readonly draw: (close: M, closeAnd: CloseAnd<M>) => Contents<M>;
	readonly id: string;
}

function popup<M>(h: Html.H<M>, parts: Parts, { draw, id, ...header }: Box<M>, tell: Tell) {
	const shows = draw(tell({ _tag: "Shut" }), (then) => tell({ _tag: "Shut", sends: then }));
	return parts.popup(h.div.class("kit-popup kit-popover")).children(
		panelHeader(h, parts, header),
		h.div
			.class("kit-popup-content")
			.attr("id", id)
			.children(...listOf<M, Contents<M>>(shows)),
	);
}

function withButton<M>(h: Html.H<M>, opener: Opener<M>, box: Box<M>, { open, tell }: Holding): View.Child<M, unknown> {
	const place = placeIn("popover");
	const isOff = opener.elementAttrs["aria-disabled"] === "true";
	return HeadlessPopover(h, {
		onEmit: {
			RequestedClose: ({ reason }) => (staysOpen(box.id, reason) ? undefined : tell({ _tag: "Shut" })),
			RequestedOpen: () => tell({ _tag: "Opened", sends: messageOf(opener.handlers.click, keyboardClick) }),
			Settled: () => undefined,
		},
		props: { align: "end", open, sideOffset: 6 },
		view: (parts) =>
			drawnIn(place, () =>
				contents(h).children(
					isOff ? opener : parts.trigger({ element: opener }),
					parts.portal(h.div)?.children(parts.positioner(h.div.class("kit-popover-place")).children(popup(h, parts, box, tell))),
				),
			),
	});
}

// Opens beside its button, and the page behind it stays usable. Returns the button.
export function Popover<M, RB, const C extends Contents<M>>(
	h: Html.H<M>,
	title: string,
	{ button, description }: PopoverOptions<Opener<M, RB>>,
	draw: (close: M, closeAnd: CloseAnd<M>) => C,
): Opener<M, RB | View.Requirements<C>> {
	const id = idOf(h, "popover", title);
	const inside = idsShown<M>((close) => draw(close, (then) => then));
	const drawn = button.forward((opener) => {
		const name = nameOf(h, { about: button.elementKey ?? "", inside, kind: "panel", said: wordsOf(opener), words: title });
		return Holder(h, name, { control: (holding) => withButton(h, opener, { description, draw, id, title }, holding) });
	});
	return trusted<Opener<M, RB | View.Requirements<C>>>(drawn);
}
