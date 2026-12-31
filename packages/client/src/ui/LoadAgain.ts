import { Effect, Schema } from "effect";
import { Command } from "effect/ui";
import { openAgain } from "#adapters/openAgain.ts";

const Load = Schema.declare((value): value is Effect.Effect<unknown, unknown> => Effect.isEffect(value));

// Loads the code of a page once more, and the whole document where that does not come.
export const LoadAgain = Command.make("LoadAgain", { args: { load: Load } }, ({ load }) =>
	load.pipe(
		Effect.catch(() => openAgain),
		Effect.ignore,
	),
);
