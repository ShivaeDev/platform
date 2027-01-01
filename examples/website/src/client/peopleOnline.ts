import * as AsyncResult from "effect/reactivity/AsyncResult";
import { asResult } from "@shivaedev/client/ui/asResult.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { creature } from "#client/creature/creature.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";

const MAX_CREATURES_SHOWN = 7;

// Who has the page open, in its top bar, like the round pictures at the top of a shared document. A visitor without a creature is only counted as
// watching. It shows nothing while the answer loads or when it fails, because the page works without it.
export function peopleOnline(board: ContractClient<typeof Board>) {
	return part("PeopleOnline", {
		queries: () => ({ result: asResult(board.peopleOnline.query()) }),
		view: (h, { result }) => {
			const people = AsyncResult.getOrElse(result, () => undefined);
			if (people === undefined) {
				return false;
			}
			const hiddenCount = people.creatures.length - MAX_CREATURES_SHOWN;
			return h.ul
				.class("people-online")
				.attr("aria-label", "Who is here")
				.children(
					people.creatures
						.slice(0, MAX_CREATURES_SHOWN)
						.map((look) =>
							h.li.key(`${look.id}`).attr("title", look.name).children(creature(h, look), h.span.class("kit-hidden").children(look.name)),
						),
					hiddenCount > 0 && h.li.key("hidden-count").children(`+${hiddenCount}`),
					people.watchingCount > 0 && h.li.key("watching").class("watching-count").children(`${people.watchingCount} watching`),
					people.isBoardFull && h.li.key("full").class("watching-count").children("full right now"),
				);
		},
	});
}
