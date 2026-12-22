import { Effect, Fiber, Schema } from "effect";
import { HttpClientRequest, type HttpClientResponse } from "effect/http";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { readBoundedBody, readBoundedJson, readBoundedText } from "#body.ts";
import { bodyExcerptDeadline } from "#bodyExcerpt.ts";
import { isRemoteStatusError } from "#errors.ts";
import type { ClientEngine } from "#test/http-client/engine.ts";
import { failureOf } from "#test/http-client/failureOf.ts";

const Named = Schema.Struct({ name: Schema.String });

const bounded = Effect.fnUntraced(function* (response: HttpClientResponse.HttpClientResponse, format: "bytes" | "text" | "json", limit: number) {
	switch (format) {
		case "bytes":
			return yield* readBoundedBody(response, limit);
		case "text":
			return yield* readBoundedText(response, limit);
		case "json":
			return yield* readBoundedJson(response, limit, Schema.String);
	}
});

export function clientVerbs({ client, rawClient, remote, statusFailures }: ClientEngine, story: { tell: (line: string) => void }) {
	function pathOf(url: string) {
		return url.startsWith(remote.url) ? url.slice(remote.url.length) : url;
	}
	function answered<A, E, R>(effect: Effect.Effect<A, E, R>) {
		return Effect.catch(effect, (error) => {
			const described = failureOf(error);
			if (described === undefined) {
				return Effect.fail(error);
			}
			if (isRemoteStatusError(error)) {
				statusFailures.push(error);
			}
			return Effect.succeed(described);
		});
	}
	function body(reading: string) {
		story.tell(`the client GETs /body and reads it ${reading}`);
		return client().get(`${remote.url}/body`);
	}
	function post() {
		story.tell("the client POSTs /answer?token=private");
		return answered(
			Effect.gen(function* () {
				const response = yield* client().execute(HttpClientRequest.post(`${remote.url}/answer?token=private`));
				return { body: yield* response.json, requestId: response.headers["x-request-id"], status: response.status };
			}),
		);
	}
	return {
		failureExcerpt: () => Effect.sync(() => statusFailures.at(-1)?.bodyExcerpt ?? "no excerpt"),
		failureMessage: () => Effect.sync(() => statusFailures.at(-1)?.message),
		post,
		postUntilExcerptDeadline: () =>
			Effect.gen(function* () {
				const pending = yield* Effect.forkScoped(post());
				yield* untilTimer(bodyExcerptDeadline);
				story.tell("one second passes while the error body stays open");
				return yield* passes(bodyExcerptDeadline, Fiber.join(pending));
			}),
		readBody: (format: "bytes" | "text" | "json", limit: number) => {
			story.tell(`the client GETs /body and reads ${format} within ${limit} bytes`);
			return answered(
				rawClient()
					.execute(HttpClientRequest.get(`${remote.url}/body`))
					.pipe(Effect.flatMap((response) => bounded(response, format, limit))),
			);
		},
		readBytes: (limit: number) => answered(Effect.flatMap(body(`within ${limit} bytes`), (response) => readBoundedBody(response, limit))),
		readJson: (limit: number) =>
			answered(Effect.flatMap(body(`as JSON { name: string } within ${limit} bytes`), (response) => readBoundedJson(response, limit, Named))),
		readPaper: () => {
			story.tell("the client reads /paper within 5 bytes");
			return answered(
				client()
					.get(`${remote.url}/paper`)
					.pipe(Effect.flatMap((response) => readBoundedText(response, 5))),
			);
		},
		readText: (limit: number) => answered(Effect.flatMap(body(`as text within ${limit} bytes`), (response) => readBoundedText(response, limit))),
		refusedRequest: () =>
			Effect.sync(() => {
				const refused = statusFailures.at(-1);
				return refused === undefined ? "nothing refused" : `${refused.method} ${pathOf(refused.url)}`;
			}),
		remoteHost: () => Effect.sync(() => new URL(remote.url).host),
		requests: () => Effect.sync(() => remote.requests.map(({ method, path }) => `${method} ${path}`)),
	};
}
