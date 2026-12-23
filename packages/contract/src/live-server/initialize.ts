import { Effect, Random } from "effect";

export const initialize = Effect.gen(function* () {
	const resyncKey = `@shivaedev/contract/resync/${yield* Random.nextInt}`;
	const syncClients = new Map<string, Set<(id: number) => void>>();
	return { resyncKey, syncClients };
});
