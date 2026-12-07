import { Deferred, Duration, Effect, PubSub, Schema, type Scope, Stream } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import { type ReadFailure, Rejected } from "@shivaedev/agent/failures.ts";
import { readBoundedJson } from "@shivaedev/http/body.ts";
import { checkStatus } from "@shivaedev/http/checkStatus.ts";
import { filterStatus } from "@shivaedev/http/filterStatus.ts";
import { opencodeFailure, unavailable } from "#failure.ts";
import type { OpencodeRequest } from "#OpencodeRequest.ts";
import { openSseBuffer } from "#openSseBuffer.ts";
import type { ProviderPort } from "#Provider.ts";
import type { ToolSessions } from "#toolSessions.ts";

// Every call answers before any model work: prompt_async replies once the input is queued. The slowest is a
// directory's first request, which OpenCode holds until that project's instance has loaded its config,
// plugins and MCP servers, so one minute leaves room for a cold start and still ends a hung server.
const CALL_PATIENCE_SECONDS = 60;
// The provider catalogue is the largest answer because it lists every connected provider's models with their
// metadata; 8 MiB leaves room for many large providers, while session answers are a few kilobytes.
const ANSWER_LIMIT_MIB = 8;
function boundedAnswer(response: HttpClientResponse.HttpClientResponse, route: string) {
	return readBoundedJson(response, ANSWER_LIMIT_MIB * 1024 * 1024, Schema.Unknown).pipe(
		Effect.mapError((error) =>
			opencodeFailure(error._tag === "ResponseBodyTooLarge" ? `${route} answered with more than ${ANSWER_LIMIT_MIB} MiB` : error),
		),
	);
}
function checkedPost(response: HttpClientResponse.HttpClientResponse, request: OpencodeRequest) {
	return HttpClientResponse.matchStatus(response, {
		"4xx": (refused) =>
			Effect.fail(
				new Rejected({
					backend: "opencode",
					message: `POST ${request.path} refused with HTTP ${refused.status}`,
					providerCode: String(refused.status),
				}),
			),
		orElse: (answered) => checkStatus(answered).pipe(Effect.as(answered)),
	});
}
export const makeOpencodeServer = Effect.fn("OpenCode.makeOpencodeServer")(function* (
	url: string,
	tools: ToolSessions,
): Effect.fn.Return<ProviderPort, ReadFailure, Scope.Scope | HttpClient.HttpClient> {
	const native = yield* HttpClient.HttpClient;
	const client = filterStatus(native);
	const frames = yield* PubSub.unbounded<unknown>();
	const exited = yield* Deferred.make<void, ReadFailure>();
	const ready = yield* Deferred.make<void, ReadFailure>();
	const buffer = openSseBuffer(() => undefined);
	const listen = client.get(new URL("/global/event", url).href).pipe(
		Effect.mapError(unavailable),
		Effect.flatMap((response) =>
			Deferred.succeed(ready, undefined).pipe(
				Effect.andThen(
					response.stream.pipe(
						Stream.decodeText,
						Stream.mapEffect(buffer.take),
						Stream.flatMap((taken) => Stream.fromIterable(taken)),
						Stream.runForEach((frame) => PubSub.publish(frames, frame)),
						Effect.catchTag("ProtocolFailure", (failure) => Deferred.fail(exited, failure)),
					),
				),
			),
		),
		Effect.catch((error) => Deferred.fail(ready, unavailable(error))),
		Effect.ensuring(Deferred.succeed(exited, undefined)),
	);
	yield* Effect.forkScoped(listen);
	yield* Deferred.await(ready);
	function call(method: "GET" | "POST") {
		return (request: OpencodeRequest) => {
			const address = new URL(request.path, url);
			for (const [key, value] of Object.entries(request.query)) {
				address.searchParams.set(key, value);
			}
			const req = HttpClientRequest.make(method)(address.href);
			const route = `${method} ${request.path}`;
			const send =
				method === "POST"
					? HttpClientRequest.bodyJson(req, request.body).pipe(
							Effect.mapError(opencodeFailure),
							Effect.flatMap((body) => native.execute(body).pipe(Effect.flatMap((response) => checkedPost(response, request)))),
						)
					: client.execute(req);
			return send.pipe(
				Effect.mapError((error) => (error._tag === "Rejected" || error._tag === "ProtocolFailure" ? error : unavailable(error))),
				Effect.flatMap((response) => (response.status === 204 ? Effect.succeed(undefined) : boundedAnswer(response, route))),
				Effect.timeoutOrElse({
					duration: Duration.seconds(CALL_PATIENCE_SECONDS),
					orElse: () => Effect.fail(unavailable(`${route} got no answer within ${CALL_PATIENCE_SECONDS} seconds`)),
				}),
			);
		};
	}
	return {
		exited: Deferred.await(exited),
		frames,
		get: (request) => call("GET")(request).pipe(Effect.catchTag("Rejected", (error) => Effect.fail(opencodeFailure(error.message)))),
		post: call("POST"),
		tools,
	};
});
