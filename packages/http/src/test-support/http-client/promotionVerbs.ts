import { Effect, Fiber } from "effect";
import { HttpClientRequest } from "effect/http";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import type { ApiClient, ApiClientError } from "#apiClient.ts";
import type { ClientEngine } from "#test/http-client/engine.ts";

interface PromotionEngine<TSource, TAnswer> {
	readonly clientOf: (source: TSource) => Pick<ApiClient<unknown, never, unknown>, "send"> | undefined;
	readonly remote: ClientEngine["remote"];
	readonly settled: (call: Effect.Effect<string, ApiClientError>) => Effect.Effect<TAnswer>;
}

export function promotionVerbs<TSource extends string, TAnswer>(
	{ clientOf, remote, settled }: PromotionEngine<TSource, TAnswer>,
	story: { tell: (line: string) => void },
) {
	function promotes(source: TSource) {
		story.tell(`${source} promotes a release`);
		const client = clientOf(source);
		return client === undefined
			? Effect.die("No API client was built")
			: settled(client.send(HttpClientRequest.post(`${remote.url}/promotions`)).pipe(Effect.as("sent")));
	}
	return {
		abandonedPromotion: () =>
			remote
				.untilAbandoned(({ path }) => path === "/promotions", { name: "abandoned promotion answer" })
				.pipe(Effect.map(({ method, path }) => `${method} ${path}`)),
		promotes,
		promotions: () => Effect.sync(() => remote.requests.filter(({ path }) => path === "/promotions").map(({ method }) => method)),
		promotionTimesOut: (source: TSource) =>
			Effect.gen(function* () {
				const promoting = yield* promotes(source).pipe(Effect.forkScoped);
				yield* untilTimer("5 seconds");
				story.tell("the five-second deadline passes");
				return yield* passes("5 seconds", Fiber.join(promoting));
			}),
	};
}
