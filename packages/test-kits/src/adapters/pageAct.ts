import { Effect } from "effect";
import type { ScreenDriverOptions } from "@shivaedev/test-story/server/screenDriver.ts";

type PageAct = NonNullable<ScreenDriverOptions["act"]>;

// An app on Effect UI has no React installed, and its page needs no act.
const react = Effect.runSync(
	Effect.cached(
		Effect.promise(() =>
			Promise.all([import("@shivaedev/test-story/client/reactAct.ts"), import("@shivaedev/test-story/client/adapters/react.ts")]).catch(
				() => undefined,
			),
		),
	),
);

export const pageAct: Effect.Effect<PageAct> = Effect.map(react, (loaded) => loaded?.[0].reactAct ?? ((action) => action()));

export const act = Effect.fnUntraced(function* <A, E, R>(body: Effect.Effect<A, E, R>) {
	const loaded = yield* react;
	return yield* loaded === undefined ? body : loaded[1].act(body);
});
