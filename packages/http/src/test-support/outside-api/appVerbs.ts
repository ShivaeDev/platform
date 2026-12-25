import { inspect } from "node:util";
import { DateTime, type Duration, Effect, Fiber, Option, Schema } from "effect";
import { HttpClientRequest } from "effect/http";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import type { ApiClientError } from "#apiClient.ts";
import { type Engine, Food } from "#test/outside-api/engine.ts";

const Energy = Schema.Struct({ energy: Schema.Number });

function printed(value: unknown) {
	return inspect(value, { depth: Number.POSITIVE_INFINITY, getters: true, maxArrayLength: null, maxStringLength: null, showHidden: true });
}

function described({ reason, retryAfter, status }: ApiClientError) {
	const answered = status === undefined ? reason : `${reason} ${status}`;
	return retryAfter === undefined ? answered : `${answered}, again at ${DateTime.formatIso(retryAfter).slice("1970-01-01T".length, -".000Z".length)}`;
}

export function appVerbs(
	{ api: { service }, clientOf, failures, logs, recording, silences, spans }: Engine,
	story: { readonly tell: (line: string) => void },
) {
	function settled<A>(call: Effect.Effect<A, ApiClientError>) {
		return call.pipe(
			Effect.provide(recording),
			Effect.catchTag("ApiClientError", (error) =>
				Effect.sync(() => {
					failures.push(error);
					return described(error);
				}),
			),
		);
	}
	function read(source: string, request: HttpClientRequest.HttpClientRequest | string, schema: Schema.ConstraintDecoder<unknown> = Food) {
		return clientOf(source).pipe(
			Effect.flatMap((client) => settled(client.read(request, schema).pipe(Effect.map(Option.getOrElse(() => "no such food"))))),
		);
	}
	function looksUp(food: string, source = "foods") {
		story.tell(`the app looks up ${food} at ${source}`);
		return read(source, `${service.url}/foods/${food}`);
	}
	return {
		changes: (path: string, fields: Readonly<Record<string, string>>) => {
			story.tell(`the app changes ${path}`);
			const request = HttpClientRequest.post(`${service.url}${path}`).pipe(HttpClientRequest.bodyUrlParams(fields));
			return Effect.flatMap(clientOf("foods"), (client) => settled(client.write(request, Food)));
		},
		commands: (path: string) => {
			story.tell(`the app sends the command ${path}`);
			return Effect.flatMap(clientOf("foods"), (client) =>
				settled(client.send(HttpClientRequest.post(`${service.url}${path}`)).pipe(Effect.as("accepted"))),
			);
		},
		errorsLogged: () => Effect.sync(() => logs.logs.filter(({ level }) => level === "Error").map(({ message }) => message)),
		explanation: () =>
			Effect.sync(() => {
				const failure = failures.at(-1);
				return { errorBody: failure?.errorBody ?? "none", excerpt: failure?.bodyExcerpt ?? "none" };
			}),
		logLines: () => Effect.sync(() => logs.logs.map(({ annotations }) => annotations)),
		looksUp,
		looksUpEnergy: (food: string) => {
			story.tell(`the app looks up only the energy of ${food}`);
			return read("foods", `${service.url}/foods/${food}`, Energy);
		},
		looksUpFor: (time: Duration.Input, food: string, source = "foods") =>
			Effect.gen(function* () {
				const pending = yield* Effect.forkScoped(looksUp(food, source));
				yield* untilTimer(time);
				yield* silences.get(food)?.waiting ?? Effect.die(new Error(`The API is not silent about ${food}`));
				story.tell(`${String(time)} pass`);
				return yield* passes(time, Fiber.join(pending));
			}),
		looksUpPage: (food: string, page: string) => {
			story.tell(`the app looks up page ${page} of ${food}`);
			return read("foods", HttpClientRequest.get(`${service.url}/foods/${food}`, { urlParams: { page } }));
		},
		requestIsGivenUp: (path: string) =>
			service.untilAbandoned((request) => request.path === path, { name: `${path} given up` }).pipe(Effect.as("given up")),
		requests: () => Effect.sync(() => service.requests.map(({ method, path }) => `${method} ${path}`)),
		searches: (criteria: Readonly<Record<string, string>>, language = "en") => {
			story.tell(`the app searches foods for ${JSON.stringify(criteria)} in ${language}`);
			return HttpClientRequest.post(`${service.url}/foods/search`).pipe(
				HttpClientRequest.setHeader("accept-language", language),
				HttpClientRequest.bodyJson(criteria),
				Effect.orDie,
				Effect.flatMap((request) => read("foods", request)),
			);
		},
		searchesSeen: () =>
			Effect.sync(() =>
				service.requests
					.filter(({ path }) => path === "/foods/search")
					.map(({ body, headers }) => `${headers["accept-language"]} ${body.toString()}`),
			),
		seenIn: (secret: string) =>
			Effect.sync(() => {
				const texts = {
					failure: printed(failures),
					log: printed(logs.logs),
					span: printed(spans),
				};
				return Object.entries(texts).flatMap(([place, text]) => (text.includes(secret) ? [place] : []));
			}),
		timePasses: (time: Duration.Input) => {
			story.tell(`${String(time)} pass`);
			return passes(time, Effect.void);
		},
	};
}
