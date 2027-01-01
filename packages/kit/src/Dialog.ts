import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Drawer } from "effect/ui/kit";
import { trusted } from "#adapters/trusted.ts";
import type { MenuItem } from "#menu/rowsOf.ts";
import type { Contents } from "#opening/listOf.ts";
import type { Opener } from "#opening/Opener.ts";
import { openMethod } from "#opening/openMethod.ts";
import { type Panel, panelOfButton, panelOfPage } from "#opening/panel.ts";
import type { Said } from "#Said.ts";

interface Look {
	readonly description?: Said;
	readonly from?: "left" | undefined;
}

export type DialogOptions<M, B> = Look &
	({ readonly button: B; readonly onClose?: undefined } | { readonly button?: undefined; readonly onClose: M });

// Closes and tells the page. What the page opens it also closes, in the update of that message.
export type CloseAnd<M, B> = Opener<M> extends B ? "The page has `onClose`, so it closes it itself" : (then: M) => M;

export type DialogOf<M, B, C> =
	Opener<M> extends B
		? Html.Element<M, View.Requirements<C>>
		: View.WithRequirements<B, View.Requirements<C>> & (B extends MenuItem ? MenuItem : unknown);

// Comes up from the bottom of a phone, and stands in the middle of a computer. Returns its button, or without one the place where it stands.
export function Dialog<M, B extends Opener<M>, const C extends Contents<M>>(
	h: Html.H<M>,
	title: string,
	options: DialogOptions<M, B>,
	draw: (close: M, closeAnd: CloseAnd<M, B>) => C,
): DialogOf<M, B, C> {
	const { description, from } = options;
	const panel: Panel<M> = {
		behaves: ({ onClose, onSettled, open, view }) =>
			Drawer(h, {
				onEmit: {
					RequestedClose: ({ reason }) => onClose(reason),
					RequestedOpen: () => undefined,
					Settled: () => onSettled,
					Snapped: () => undefined,
				},
				props: { forceRenderBackdrop: true, open, openMethod: openMethod(), swipeDirection: from ?? "down", virtualKeyboard: true },
				view,
			}),
		description,
		draw: ({ close, closeAnd }) => draw(close, trusted<CloseAnd<M, B>>(closeAnd)),
		look: `kit-sheet kit-sheet-${from ?? "bottom"}`,
		title,
	};
	return trusted<DialogOf<M, B, C>>(
		options.button === undefined ? panelOfPage(h, panel, trusted<M>(options.onClose)) : panelOfButton(h, panel, options.button),
	);
}
