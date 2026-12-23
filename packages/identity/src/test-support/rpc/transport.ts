import { Effect, Option } from "effect";
import { Headers, HttpServerRequest, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { RpcSerialization } from "effect/rpc";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { localRpcGuard, loopbackOnly } from "#server/adapters/local.ts";
import { transportHeaders } from "#server/transportHeaders.ts";

type Answer = "served" | "forbidden" | `inconsistent: ${string}`;

function answerOf(calls: number, status: number): Answer {
	if (calls === 1 && status === HttpStatus.fromLiteral("NoContent")) {
		return "served";
	}
	if (calls === 0 && status === HttpStatus.fromLiteral("Forbidden")) {
		return "forbidden";
	}
	return `inconsistent: ${calls} handler calls and HTTP ${status}`;
}

const guard = Effect.fnUntraced(function* (address: string | undefined, host: string) {
	let calls = 0;
	const headers = { "content-type": "application/ndjson", host };
	const request = HttpServerRequest.fromWeb(new Request("http://internal.test/rpc", { headers })).modify({
		remoteAddress: Option.fromNullishOr(address),
	});
	const response = yield* localRpcGuard(
		Effect.sync(() => {
			calls += 1;
			return HttpServerResponse.empty();
		}),
	).pipe(Effect.provideService(HttpServerRequest.HttpServerRequest, request), Effect.provide(RpcSerialization.layerNdjson));
	return answerOf(calls, response.status);
});

export const transport = storyKit({
	create: () => logRecorder,
	name: "RPC transport",
	stages: [],
	verbs: (recorder, story) => ({
		localRequestFrom: (address: string | undefined, host = "localhost") => {
			story.tell(`a request to ${host} from ${address ?? "an unknown peer"} reaches the RPC guard`);
			return guard(address, host).pipe(Effect.provide(recorder.layer));
		},
		loopbackPageWithoutAddress: () =>
			Effect.gen(function* () {
				story.tell("a Fetch page request to localhost without a transport address reaches the loopback-only handler");
				const response = yield* loopbackOnly(Effect.succeed(HttpServerResponse.empty())).pipe(
					Effect.provideService(
						HttpServerRequest.HttpServerRequest,
						HttpServerRequest.fromWeb(new Request("http://localhost/", { headers: { host: "localhost" } })),
					),
				);
				return response.status === HttpStatus.fromLiteral("NoContent") ? "served" : "forbidden";
			}),
		transportHeaders: (message: Readonly<Record<string, string>>) => {
			story.tell(`an RPC message with headers ${JSON.stringify(message)} arrives outside any HTTP request`);
			return Effect.map(transportHeaders(Headers.fromInput(message)), (headers) => ({ ...headers }));
		},
		warnings: () => Effect.sync(() => recorder.logs.map(({ message }) => String(message))),
	}),
});
