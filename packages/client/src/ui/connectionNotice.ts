import { Effect, Layer, Stream } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { clientActivity } from "@shivaedev/contract/clientActivity.ts";
import type { AppClient } from "#ui/connect.ts";
import { Notices } from "#ui/Notices.ts";

export const NO_CONNECTION = "no connection";
const MESSAGE = "No connection. What you see may be out of date until there is one again.";

// What was read stays on the screen without a connection and looks as if it were current, so somebody has to be told. A short loss is over
// before anybody notices.
export function connectionNotice(client: AppClient): Layer.Layer<never, never, AtomRegistry.AtomRegistry | Notices> {
	return Layer.effectDiscard(
		Effect.gen(function* () {
			const registry = yield* AtomRegistry.AtomRegistry;
			const { close, post } = yield* Notices;
			const tells = Effect.gen(function* () {
				yield* Effect.sleep("4 seconds");
				yield* post({ id: NO_CONNECTION, kind: "success", message: MESSAGE, stays: true });
				return yield* Effect.never;
			}).pipe(Effect.ensuring(close(NO_CONNECTION)));
			yield* AtomRegistry.toStream(registry, clientActivity(client).connectionStatus).pipe(
				Stream.map((status) => status === "live"),
				Stream.changes,
				Stream.switchMap((isLive) => (isLive ? Stream.empty : Stream.fromEffect(tells))),
				Stream.runDrain,
				Effect.forkScoped,
			);
		}),
	);
}
