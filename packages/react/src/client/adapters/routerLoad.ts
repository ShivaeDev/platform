import type { AnyRouter } from "@tanstack/react-router";
import { Effect } from "effect";
import { PrerenderFailure } from "#client/PrerenderFailure.ts";

export function routerLoad(path: string, router: AnyRouter): Effect.Effect<void, PrerenderFailure> {
	return Effect.tryPromise({
		catch: (cause) =>
			new PrerenderFailure({ message: `the marketing page ${path} failed to load: ${cause instanceof Error ? cause.message : String(cause)}` }),
		try: () => router.load(),
	});
}
