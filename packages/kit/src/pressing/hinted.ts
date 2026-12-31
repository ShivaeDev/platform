import type { Component } from "effect/ui";
import type { Html } from "effect/ui/html";
import { standsAs } from "#adapters/standsAs.ts";
import { contents } from "#contents.ts";
import { drawnIn } from "#naming/drawnIn.ts";
import type { Name } from "#naming/Name.ts";
import { TooltipBehavior } from "#pressing/TooltipBehavior.ts";

interface Hint {
	readonly called: string | undefined;
	readonly why: string | undefined;
}

type Parts = Pick<Component.Headless.Parts<typeof TooltipBehavior>, "popup" | "positioner">;

function bubble<M>(h: Html.H<M>, { popup, positioner }: Parts, { called, why }: Hint) {
	const name = h.span
		.class(why !== undefined && "kit-tooltip-name")
		.attr("aria-hidden", "true")
		.children(called);
	return positioner(h.div.class("kit-tooltip-place")).children(popup(h.div.class("kit-tooltip")).children(called !== undefined && name, why));
}

// Says what a button with only an icon is called, and why a button is off: to a mouse that rests on it, to whoever reaches it with the
// keyboard, to a finger that presses it and to a screen reader. Where there is nothing to say it stands there all the same, so the button
// stays the same element, and keeps the focus, when there is.
export function hinted<M, R, E, N, T extends "a" | "button">(
	h: Html.H<M>,
	control: Html.Element<M, R, E, N, T>,
	{ called, name, why }: Hint & { readonly name: Name },
) {
	const isOff = why !== undefined;
	const tip = TooltipBehavior(h, {
		props: { describes: isOff, onPress: isOff },
		view: (tooltip) =>
			drawnIn(name.place, () =>
				contents(h).children(
					tooltip.trigger(control),
					// A screen reader needs what describes a button also while nobody sees it. Its own words it says anyway.
					(isOff || (called !== undefined && tooltip.open)) && bubble(h, tooltip, { called, why }),
					isOff
						&& h.span
							.class("kit-hidden")
							.attr("role", "status")
							.children(tooltip.presses > 0 && h.span.key(`${tooltip.presses}`).children(why)),
				),
			),
	});
	return standsAs<M, R>(h, tip, name);
}
