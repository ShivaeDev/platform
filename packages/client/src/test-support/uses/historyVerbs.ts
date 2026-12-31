import { Effect } from "effect";
import type { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import type { Uses } from "#test/uses/open.ts";

export function historyVerbs({ opens: goes, page, work }: Uses, driver: ReturnType<typeof screenDriver>) {
	const settles = Effect.suspend(() => driver.settle());
	const leansBack = Effect.promise(() => work.act(() => Promise.resolve(page.go?.(-1))));
	return {
		at: () => Effect.sync(() => page.href?.()),
		follows: (name: string) => Effect.andThen(driver.click({ name, role: "link" }), settles),
		goesBack: () => Effect.andThen(leansBack, settles),
		keepsInHistory: () => Effect.sync(() => JSON.stringify(globalThis.history.state)),
		leansBack: () => leansBack,
		// The browser keeps what stands in the history through a reload, as a copy without its classes.
		reloads: () =>
			Effect.gen(function* () {
				const kept = structuredClone(globalThis.history.state);
				yield* page.close ?? Effect.void;
				const replace = globalThis.history.replaceState;
				globalThis.history.replaceState = (_, unused, url) => {
					globalThis.history.replaceState = replace;
					replace.call(globalThis.history, kept, unused, url);
				};
				yield* goes(page.href?.() ?? "/");
			}),
	};
}
