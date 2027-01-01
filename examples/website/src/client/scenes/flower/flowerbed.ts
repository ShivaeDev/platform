import { Effect, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { asResult } from "@shivaedev/client/ui/asResult.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { backoff } from "@shivaedev/errors/backoff.ts";
import type { Api } from "#client/Api.ts";
import { AppOrder } from "#client/scenes/AppOrder.ts";
import { Events, flowerPlot } from "#client/scenes/flower/plot.ts";
import type { Petals } from "#modules/chalk/Flower.ts";
import { COLOURS } from "#modules/chalk/shapes.ts";

interface NewFlower {
	readonly isGuest: boolean;
	readonly petals: typeof Petals.Type;
}

// Connects the flower scene, which plot.ts draws, to the server: it reads the newest flowers and saves the one that the visitor draws. Only somebody
// with a session can save. Every session on this site is a guest session, so `becomeGuest` starts one for a visitor who is not a guest yet. The
// retries go on for a few minutes, in case they draw while offline. `order` is the app that the visitor asks for in the first scene.
export function flowerbed({ board, visitor }: Api, becomeGuest: Effect.Effect<unknown, unknown, AtomRegistry.AtomRegistry>) {
	function saveFlower({ isGuest, petals }: NewFlower) {
		return Effect.andThen(isGuest ? Effect.void : becomeGuest, visitor.plantFlower.run({ petals })).pipe(
			Effect.retry({ schedule: backoff("1 second", "15 seconds"), times: 20 }),
		);
	}
	const FlowerPlot = flowerPlot((petals, isGuest) => send(saveFlower, { isGuest, petals }));
	return part("Flowerbed", {
		events: Events,
		props: { colour: Schema.Literals(COLOURS), isGuest: Schema.Boolean, order: AppOrder },
		queries: () => ({ flowersResult: asResult(board.newestFlowers.query()) }),
		view: (h, { colour, flowersResult, isGuest, order }) => {
			const savedFlowers = AsyncResult.getOrElse(flowersResult, () => ({ newest: [], ownFlower: null }));
			return FlowerPlot(h, { onEmit: { FlowerPlanted: Events.FlowerPlanted }, props: { colour, isGuest, order, savedFlowers } });
		},
	});
}
