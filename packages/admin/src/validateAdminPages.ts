import { Effect } from "effect";
import type { AdminPage } from "#page.ts";
import { validateAdminRoutes } from "#validateAdminRoutes.ts";

// One page cannot replace another: their paths and RPC tags, including generated subscriptions, must not collide.
export const validateAdminPages = Effect.fnUntraced(function* (pages: readonly AdminPage[]) {
	const tags = new Set<string>();
	for (const page of pages) {
		for (const tag of page.contract.requests.keys()) {
			if (tags.has(tag)) {
				yield* Effect.die(new Error(`Duplicate admin RPC tag: ${tag}`));
			}
			tags.add(tag);
		}
	}
	yield* validateAdminRoutes(pages.map((page) => page.route));
});
