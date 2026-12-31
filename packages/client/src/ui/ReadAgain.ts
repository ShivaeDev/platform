import { Effect, Schema } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command } from "effect/ui";
import { retainedQueries } from "@shivaedev/contract/retainedQueries.ts";

const LIMIT = "5 seconds";

// Reads what the pages that are gone had shown. One that crashed let go of its queries before their new answers came, and would draw the
// remembered ones again.
export class ReadAgain extends Command.Service<ReadAgain>()("ReadAgain", { success: Schema.Void }) {
	static readonly layer = this.toLayer(
		Effect.map(
			AtomRegistry.AtomRegistry,
			(registry) => () =>
				Effect.forEach(
					registry.get(retainedQueries).idle(),
					(query) => Effect.ignore(AtomRegistry.getResult(registry, query, { suspendOnWaiting: true })),
					{ concurrency: "unbounded", discard: true },
				).pipe(Effect.timeoutOption(LIMIT), Effect.asVoid),
		),
	);
}
