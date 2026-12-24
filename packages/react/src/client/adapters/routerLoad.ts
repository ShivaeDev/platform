import type { AnyRouter } from "@tanstack/react-router";
import { Effect } from "effect";
import { PrerenderFailure } from "#client/PrerenderFailure.ts";

export function routerLoad(path: string, router: AnyRouter): Effect.Effect<void, PrerenderFailure> {
	return Effect.tryPromise({
		catch: (cause) => new PrerenderFailure({ message: `the page ${path} failed to load: ${cause instanceof Error ? cause.message : String(cause)}` }),
		try: async () => {
			await router.load();
			// The router shows its error screen for a route that throws, and nobody may be sent that as a page.
			const broken = router.stores.matches.get().find(({ status }) => status === "error");
			if (broken !== undefined) {
				throw broken.error;
			}
		},
	});
}
