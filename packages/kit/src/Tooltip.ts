import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { TooltipAlign, TooltipSide } from "effect/ui/kit";
import { TooltipBehavior } from "#TooltipBehavior.ts";

export interface TooltipOptions<B, W> {
	readonly align?: TooltipAlign | undefined;
	readonly button: B;
	readonly key?: string | undefined;
	readonly side?: TooltipSide | undefined;
	readonly words: W;
}

// Returns the button, so it can still open a menu.
export function Tooltip<M, R, E, N, T extends "a" | "button", W extends View.Input<M, unknown>>(
	h: Html.H<M>,
	{ align, button, key, side, words }: TooltipOptions<Html.Element<M, R, E, N, T>, W>,
) {
	const contents = h.span.style({ display: "contents" });
	return button.forward((drawn) =>
		contents.children(
			TooltipBehavior(h, {
				key: key ?? (typeof words === "string" ? words : undefined),
				props: { align, side },
				view: (tooltip) =>
					contents.children(
						tooltip.trigger(drawn),
						tooltip.positioner(h.div.class("kit-tooltip-place")).children(tooltip.popup(h.div.class("kit-tooltip")).children(words)),
					),
			}),
		),
	);
}
