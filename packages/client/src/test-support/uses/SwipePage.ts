// Both, the deck of films: src/modules/items/client/Rating.tsx with UndoAnswer.tsx. An answered card leaves at once and comes back when its
// answer was not saved. The first card is marked as seen. A match opens over the page.
import { identity } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Dialog } from "@shivaedev/kit/Dialog.ts";
import { api } from "#test/uses/api/api.ts";
import type { Answer, Item } from "#test/uses/records.ts";

export const SwipePage = page("/swipe", {
	queries: () => ({ deck: api.items.deck.query({ genre: null }) }),
	starts: ({ deck: [card] }, before) =>
		card !== undefined && card.id !== before?.deck[0]?.id && send(api.items.markSeen, { itemId: card.id }, { silent: true }),
	state: { answered: identity<{ item: Item; value: typeof Answer.Type } | null>(null), match: identity<Item | null>(null) },
	title: "What to watch",
	view: (h, { answered, deck, match, sending, set, title }) => {
		const card = deck.find(({ id }) => !sending(api.items.respond, { itemId: id }));
		return h.main(
			h.h1(title),
			card === undefined
				? h.p("You have seen them all.")
				: h.section.attr("aria-label", "Swipe").children(
						h.h2(card.title),
						(["no", "maybe", "yes"] as const).map((value) =>
							Button(h, value, {
								onDone: ({ matched }) => set({ answered: { item: card, value }, ...(matched && { match: card }) }),
								runs: send(api.items.respond, { itemId: card.id, value }, { about: card.id }),
							}).key(value),
						),
					),
			answered !== null
				&& h.p(
					`You said ${answered.value} to “${answered.item.title}”.`,
					Button(h, "Undo", { onDone: set({ answered: null }), runs: send(api.items.undoAnswer, { itemId: answered.item.id }) }),
				),
			match !== null && Dialog(h, "It's a match", { onClose: set({ match: null }) }, () => h.p(`You both said yes to “${match.title}”.`)),
		);
	},
	who: "signedIn",
});
