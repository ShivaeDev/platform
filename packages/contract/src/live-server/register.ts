import { Effect } from "effect";
import type { Key } from "@shivaedev/changes/keys.ts";
import { openLiveHints } from "#adapters/openLiveHints.ts";
import type { initialize } from "#live-server/initialize.ts";

export function register(state: Effect.Success<typeof initialize>) {
	return Effect.fn("LiveServer.register")((keys: readonly Key[], syncClient?: string) => openLiveHints(state, keys, syncClient));
}
