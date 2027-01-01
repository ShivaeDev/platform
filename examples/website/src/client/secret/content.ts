import { Array as Arr, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { UiSchema } from "effect/ui";
import { asResult } from "@shivaedev/client/ui/asResult.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { cheeringCrowd } from "#client/secret/cheeringCrowd.ts";
import { sheetFrame } from "#client/sheetFrame.ts";
import { toolIcon } from "#client/tools/icon.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";

const Events = UiSchema.TaggedEnum({ ChalkTaken: {}, PressedReplay: {} });

// What the secret tells a visitor who has drawn a flower: the website is live, and other people see what they draw. The creatures of those people
// cheer with that flower, and two buttons offer to draw along or to watch a replay of the day. When more people are here
// than the server can keep up to date, the visitor waits for a place and can only watch the replay. `hasToolInHand` says that a drawing tool is in hand.
export function secretContent(board: ContractClient<typeof Board>) {
	return part("SecretContent", {
		events: Events,
		props: { hasToolInHand: Schema.Boolean },
		queries: () => ({ flowersResult: asResult(board.newestFlowers.query()), peopleResult: asResult(board.peopleOnline.query()) }),
		view: (h, { flowersResult, hasToolInHand, peopleResult }) => {
			const { newest: newestFlowers, ownFlower } = AsyncResult.getOrElse(flowersResult, () => ({ newest: [], ownFlower: null }));
			const online = AsyncResult.getOrElse(peopleResult, () => ({ creatures: [], isBoardFull: false, watchingCount: 0 }));
			const creatures = [...online.creatures, ...newestFlowers.map((flower) => flower.creature)];
			const otherCreatures = Arr.dedupeWith(creatures, (a, b) => a.id === b.id).filter(({ id }) => id !== ownFlower?.creature.id);
			const isSomebodyElseOnline = online.creatures.length + online.watchingCount > 1;
			const flowerWords = isSomebodyElseOnline ? "Everybody watched you draw that flower." : "Everybody who comes by finds the flower you just drew.";
			const drawButton = Button(h, hasToolInHand ? "Now draw. Anywhere." : "Desecrate it with them", { icon: (icon) => toolIcon(icon, "chalk") })
				.class("take-chalk-button")
				.on("click", Events.ChalkTaken());
			const replayButton = Button(h, online.isBoardFull ? "Watch what they drew today" : "or watch what they drew today", { variant: "ghost" })
				.key("replay")
				.class("watch-replay-button")
				.on("click", Events.PressedReplay());
			const scrollHint = h.small.key("scroll-hint").class("scroll-hint").children("Press “done” to scroll again.");
			return h.div.class("scene-content").children(
				sheetFrame(h, "secret-words").children(
					h.h2.class("reveal-step").style({ "--delay": "0.1s" }).children("Actually,", h.br, "there’s a secret."),
					h.p
						.class("secret-explanation", "reveal-step")
						.style({ "--delay": "0.9s" })
						.children(
							"This whole website is live. ",
							online.isBoardFull
								? "So many people are drawing on it right now that all the chalk is taken. You get some as soon as somebody leaves."
								: flowerWords,
						),
					h.div
						.class("secret-actions", "reveal-step")
						.style({ "--delay": "2.2s" })
						.children(!online.isBoardFull && drawButton, hasToolInHand ? scrollHint : replayButton),
				),
				sheetFrame(h, "secret-stage").children(ownFlower !== null && cheeringCrowd(h, otherCreatures, ownFlower.petals)),
			);
		},
	});
}
