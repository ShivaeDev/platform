import { Effect, type Schema } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { explored } from "#test/moments/explored.ts";
import { lived, ordersOf } from "#test/moments/lived.ts";
import type { FormMessage } from "#ui/core/FormMessage.ts";
import type { Values } from "#ui/schema/Plan.ts";

const kit = storyKit({
	create: () => Effect.succeed({}),
	name: "form moments",
	stages: ["form"],
	verbs: (_, { tell }) => ({
		// Every order of so many moments in which the form ends otherwise than she expects.
		badLives: (length: number) =>
			Effect.sync(() => {
				tell(`every order of ${length} moments happens to a form`);
				return ordersOf(length).flatMap((moves) => {
					const life = lived(moves);
					return life === undefined || JSON.stringify(life.ends) === JSON.stringify(life.expected) ? [] : [{ moves: moves.join(", "), ...life }];
				});
			}),
		happensInEveryOrder: (payload: Schema.Struct<Schema.Struct.Fields>, row: Values, messages: readonly FormMessage[]) =>
			Effect.sync(() => {
				tell(`${messages.length} things, a save and its answers happen in every order`);
				return explored(payload, row, messages);
			}),
	}),
});

export const moments = { it: kit.it };
