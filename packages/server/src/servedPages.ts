import { Effect, Layer } from "effect";
import { RpcGroup } from "effect/rpc";
import type { AdminModule } from "@shivaedev/admin/server/adminPages.ts";

// Only an app with an admin page has the optional admin package.
export const servedPages = Effect.fnUntraced(function* (pages: readonly AdminModule[]) {
	return pages.length === 0
		? { group: RpcGroup.make(), handlers: Layer.empty }
		: (yield* Effect.promise(() => import("@shivaedev/admin/server/adminPages.ts"))).adminPages(...pages);
});
