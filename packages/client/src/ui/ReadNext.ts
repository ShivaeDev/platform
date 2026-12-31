import { Effect } from "effect";
import { Command } from "effect/ui";
import { Asks } from "#ui/Asks.ts";

// It yields, because Effect UI may run the first command of a component before what the component `reads` is connected.
export const ReadNext = Command.make("ReadNext", {}, () => Effect.as(Effect.yieldNow, Asks.QueryRead()));
