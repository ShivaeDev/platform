import { type Effect, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { asResult } from "@shivaedev/client/ui/asResult.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import type { Api } from "#client/Api.ts";
import { AppOrder } from "#client/scenes/AppOrder.ts";
import { Events, flowerPlot } from "#client/scenes/flower/plot.ts";
import { COLOURS } from "#modules/chalk/shapes.ts";

// Gives the flower scene, which plot.ts draws, the newest flowers of all visitors and keeps them up to date. `order` is the app that the visitor asks
// for in the first scene.
export function flowerbed(api: Api, becomeGuest: Effect.Effect<unknown, unknown, AtomRegistry.AtomRegistry>) {
	const FlowerPlot = flowerPlot(api, becomeGuest);
	return part("Flowerbed", {
		events: Events,
		props: { colour: Schema.Literals(COLOURS), isGuest: Schema.Boolean, order: AppOrder },
		queries: () => ({ flowersResult: asResult(api.board.newestFlowers.query()) }),
		view: (h, { flowersResult, ...given }) => {
			const savedFlowers = AsyncResult.getOrElse(flowersResult, () => ({ newest: [], ownFlower: null }));
			return FlowerPlot(h, { onEmit: { FlowerPlanted: Events.FlowerPlanted }, props: { ...given, savedFlowers } });
		},
	});
}
