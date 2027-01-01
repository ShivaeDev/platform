import { Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { UiSchema } from "effect/ui";
import { asResult } from "@shivaedev/client/ui/asResult.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { countOf } from "#client/people.ts";
import { crowd } from "#client/secret/crowd.ts";
import { sheetOf } from "#client/sheetOf.ts";
import { toolIcon } from "#client/tools/icon.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";

const Events = UiSchema.TaggedEnum({ PressedReplay: {}, TookChalk: {} });

// The flower was the way in. From here on the visitor sees everybody, and everybody sees them.
export function secret(board: ContractClient<typeof Board>) {
	return part("Secret", {
		events: Events,
		props: { isHolding: Schema.Boolean },
		queries: () => ({ now: asResult(board.bed.query()), people: asResult(board.here.query()) }),
		view: (h, { isHolding, now, people }) => {
			const { mine, newest } = AsyncResult.getOrElse(now, () => ({ mine: null, newest: [] }));
			const here = AsyncResult.getOrElse(people, () => undefined);
			const others = (here?.creatures ?? []).filter(({ id }) => id !== mine?.by.id);
			const wereHere = newest.map(({ by }) => by).filter(({ id }) => id !== mine?.by.id && !others.some((other) => other.id === id));
			const isWatched = countOf(here) > 1;
			return h.div.class("content").children(
				sheetOf(h, "secret-words").children(
					h.h2.class("beat").style({ "--wait": "0.1s" }).children("Actually,", h.br, "there’s a secret."),
					h.p
						.class("then", "beat")
						.style({ "--wait": "0.9s" })
						.children(
							"This whole website is live. ",
							isWatched ? "Everybody watched you draw that flower." : "Everybody who comes by finds the flower you just drew.",
						),
					h.div
						.class("beat", "takes")
						.style({ "--wait": "2.2s" })
						.children(
							Button(h, isHolding ? "Now draw. Anywhere." : "Desecrate it with them", { icon: (icon) => toolIcon(icon, "chalk") })
								.class("take")
								.on("click", Events.TookChalk()),
							isHolding
								? h.small.key("done").class("lifts").children("Press “done” to scroll again.")
								: Button(h, "or watch what they drew today", { variant: "ghost" }).key("watch").class("watch").on("click", Events.PressedReplay()),
						),
				),
				sheetOf(h, "secret-stage").children(mine !== null && crowd(h, [...others, ...wereHere], mine.petals)),
			);
		},
	});
}
