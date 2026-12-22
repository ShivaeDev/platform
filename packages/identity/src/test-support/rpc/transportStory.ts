import { Effect, Option } from "effect";
import { Headers, HttpServerRequest, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { RpcSerialization } from "effect/rpc";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { localRpcGuard, loopbackOnly } from "#server/adapters/local.ts";
import { transportHeaders } from "#server/transportHeaders.ts";

const forwarded = {
	"content-type": "application/ndjson",
	host: "internal.test",
	origin: "https://app.example",
	"x-forwarded-host": "app.example",
	"x-forwarded-proto": "https",
};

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

const guard = Effect.fnUntraced(function* (trust: string | undefined, address: string | undefined, headers: Readonly<Record<string, string>>) {
	let calls = 0;
	const request = HttpServerRequest.fromWeb(new Request("http://internal.test/rpc", { headers })).modify({
		remoteAddress: Option.fromNullishOr(address),
	});
	const response = yield* localRpcGuard(
		Effect.sync(() => {
			calls += 1;
			return HttpServerResponse.empty();
		}),
		trust,
	).pipe(Effect.provideService(HttpServerRequest.HttpServerRequest, request), Effect.provide(RpcSerialization.layerNdjson));
	return answerOf(calls, response.status);
});

export const transport = storyKit({
	create: (): { trust: string | undefined } => ({ trust: undefined }),
	name: "RPC transport",
	stages: ["configured"],
	verbs: (state, story) => ({
		forwardedRequestFrom: (address: string | undefined, changes: Readonly<Record<string, string>> = {}, removed: readonly string[] = []) => {
			const headers = Object.fromEntries(Object.entries({ ...forwarded, ...changes }).filter(([name]) => !removed.includes(name)));
			story.tell(
				`a request from ${address ?? "an unknown peer"} forwarded for https://app.example reaches the RPC guard with ${JSON.stringify(headers)}`,
			);
			return guard(state.trust, address, headers);
		},
		localRequestFrom: (address: string | undefined, host = "localhost") => {
			story.tell(`a request to ${host} from ${address ?? "an unknown peer"} reaches the RPC guard`);
			return guard(state.trust, address, { "content-type": "application/ndjson", host });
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
	}),
});

export function trustedProxy(trust: string | undefined) {
	return transport.trait(
		"configured",
		trust === undefined ? "the app configures no proxy trust" : `the app trusts the proxy ${JSON.stringify(trust)}`,
		(state) => {
			state.trust = trust;
		},
	);
}
