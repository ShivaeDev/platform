import { Effect, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { asResult } from "@shivaedev/client/ui/asResult.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { backoff } from "@shivaedev/errors/backoff.ts";
import type { Api } from "#client/Api.ts";
import { countOf } from "#client/people.ts";
import { Events, plot } from "#client/scenes/flower/plot.ts";
import { Order } from "#client/scenes/order.ts";
import type { Petals } from "#modules/chalk/Flower.ts";
import { COLOURS } from "#modules/chalk/shapes.ts";

interface Planting {
	readonly isGuest: boolean;
	readonly petals: typeof Petals.Type;
}

// A flower that was drawn without a connection is saved as soon as there is one.
export function flowerbed({ board, visitor }: Api, becomesGuest: Effect.Effect<unknown, unknown, AtomRegistry.AtomRegistry>) {
	function plant({ isGuest, petals }: Planting) {
		return Effect.andThen(isGuest ? Effect.void : becomesGuest, visitor.plant.run({ petals })).pipe(
			Effect.retry({ schedule: backoff("1 second", "15 seconds"), times: 20 }),
		);
	}
	const Plot = plot((petals, isGuest) => send(plant, { isGuest, petals }));
	return part("Flowerbed", {
		events: Events,
		props: { colour: Schema.Literals(COLOURS), isGuest: Schema.Boolean, order: Order },
		queries: () => ({ now: asResult(board.bed.query()), people: asResult(board.here.query()) }),
		view: (h, { colour, isGuest, now, order, people }) => {
			const bed = AsyncResult.getOrElse(now, () => ({ mine: null, newest: [] }));
			const isWatched = countOf(AsyncResult.getOrElse(people, () => undefined)) > 1;
			return Plot(h, { onEmit: { Planted: Events.Planted }, props: { bed, colour, isGuest, isWatched, order } });
		},
	});
}
