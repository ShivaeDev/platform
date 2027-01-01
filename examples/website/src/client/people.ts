import type { Html } from "effect/ui/html";
import { creature } from "#client/creature/creature.ts";
import type { Face } from "#modules/chalk/shapes.ts";

const FIT = 7;

export interface People {
	readonly creatures: readonly (typeof Face.Type)[];
	readonly watching: number;
}

export function countOf(here: People | undefined) {
	return (here?.creatures.length ?? 0) + (here?.watching ?? 0);
}

// Everybody who has the page open, like the round pictures at the top of a shared document. Who has no chalk yet is only counted.
export function people<M>(h: Html.H<M>, { creatures, watching }: People) {
	const more = Math.max(0, creatures.length - FIT);
	return h.ul
		.class("people")
		.attr("aria-label", "Who is here")
		.children(
			creatures
				.slice(0, FIT)
				.map(({ id, ...face }) =>
					h.li.key(`${id}`).class(face.colour).attr("title", face.name).children(creature(h, face), h.span.class("kit-hidden").children(face.name)),
				),
			more > 0 && h.li.key("more").class("more").children(`+${more}`),
			watching > 0 && h.li.key("watching").class("watching").children(`${watching} watching`),
		);
}
