import { Effect, Fiber, Schema } from "effect";
import type { HttpClientResponse } from "effect/http";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { readBoundedBody, readBoundedJson, readBoundedText } from "#body.ts";
import { bodyExcerptDeadline } from "#bodyExcerpt.ts";
import type { StatusOptions } from "#checkStatus.ts";
import { isRemoteStatusError, type RemoteStatusError } from "#errors.ts";
import { filterStatus } from "#filterStatus.ts";
import { type Engine, Refusal } from "#test/outside-api/engine.ts";

const readers = {
	bytes: readBoundedBody,
	json: (response: HttpClientResponse.HttpClientResponse, limit: number) => readBoundedJson(response, limit, Schema.String),
	text: readBoundedText,
};

export function pageVerbs({ api: { service }, failures, http }: Engine, story: { readonly tell: (line: string) => void }) {
	const host = new URL(service.url).host;
	function fetched(path: string, options: StatusOptions = {}) {
		return filterStatus(http, options).get(`${service.url}${path}`);
	}
	function refusal<A>(path: string, options: StatusOptions, seen: (error: RemoteStatusError) => A) {
		story.tell(`an integration fetches ${path}`);
		return fetched(path, options).pipe(
			Effect.flatMap(({ status }) => Effect.die(new Error(`Expected a refusal, but ${path} answered HTTP ${status}`))),
			Effect.catchIf(isRemoteStatusError, (error) => {
				failures.push(error);
				return Effect.succeed(seen(error));
			}),
		);
	}
	function message(path: string) {
		return refusal(path, {}, (error) => `${error._tag}: ${error.message.replace(host, "api")}`);
	}
	return {
		messageOf: message,
		messageOfEndless: (path: string) =>
			Effect.gen(function* () {
				const pending = yield* Effect.forkScoped(message(path));
				yield* untilTimer(bodyExcerptDeadline);
				story.tell("one second passes");
				return yield* passes(bodyExcerptDeadline, Fiber.join(pending));
			}),
		reads: (as: keyof typeof readers, path: string, limit: number) => {
			story.tell(`an integration reads ${path} as ${as}, up to ${limit} bytes`);
			return fetched(path).pipe(
				Effect.flatMap((response): Effect.Effect<unknown, Effect.Error<ReturnType<(typeof readers)[typeof as]>>> => readers[as](response, limit)),
				Effect.catchTags({
					ResponseBodyTooLarge: (error) => Effect.succeed(`over ${error.limit} bytes`),
					SchemaError: () => Effect.succeed("not the promised JSON"),
				}),
			);
		},
		refusalLabelled: (path: string, label: string, excerptBytes: number) =>
			refusal(path, { errorSchema: Refusal, excerptBytes, url: `${service.url}${label}` }, ({ errorBody, url }) => ({
				errorBody,
				path: new URL(url).pathname,
			})),
	};
}
