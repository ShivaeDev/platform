import { Effect, Random, Schema } from "effect";
import { collection } from "@shivaedev/changes/keys.ts";

export const initialize = Effect.gen(function* () {
	const resyncKey = `@shivaedev/contract/resync/${yield* Random.nextInt}`;
	const openPages = new Map<string, { readonly personId: string | undefined; readonly streams: number }>();
	const openPagesKey = collection(`@shivaedev/contract/openPages/${yield* Random.nextInt}`, Schema.String).list;
	const syncClients = new Map<string, Set<(id: number) => void>>();
	return { openPages, openPagesKey, resyncKey, syncClients };
});
