import type { Html } from "effect/ui/html";
import { creature } from "#client/creature/creature.ts";
import type { PublicCreature } from "#modules/chalk/shapes.ts";

const MAX_CREATURES_SHOWN = 7;

interface PeopleOnPage {
	readonly creatures: readonly (typeof PublicCreature.Type)[];
	readonly watchingCount: number;
}

// Everybody who has the page open, like the round pictures at the top of a shared document. A visitor without a creature is only counted as
// watchingCount.
export function creatureStack<M>(h: Html.H<M>, { creatures, watchingCount }: PeopleOnPage) {
	const hiddenCount = Math.max(0, creatures.length - MAX_CREATURES_SHOWN);
	return h.ul
		.class("people-online")
		.attr("aria-label", "Who is here")
		.children(
			creatures
				.slice(0, MAX_CREATURES_SHOWN)
				.map(({ id, ...look }) =>
					h.li.key(`${id}`).attr("title", look.name).children(creature(h, look), h.span.class("kit-hidden").children(look.name)),
				),
			hiddenCount > 0 && h.li.key("hidden-count").children(`+${hiddenCount}`),
			watchingCount > 0 && h.li.key("watching").class("watching-count").children(`${watchingCount} watching`),
		);
}
