import { Effect, Option } from "effect";
import { Headers, HttpServerRequest } from "effect/http";
import { HostClientAddress } from "@shivaedev/http/server/HostClientAddress.ts";
import { transportHeaders } from "#server/transportHeaders.ts";
export interface OriginRequest {
	readonly headers: Headers.Headers;
	readonly origin: Option.Option<string>;
	readonly remoteAddress?: Option.Option<string>;
	readonly rpc: string;
	readonly trustedProxy?: string | undefined;
}
export interface OriginPolicy {
	readonly trustedOrigins?: readonly string[];
	(request: OriginRequest): boolean;
}

export const transportOriginRequest = Effect.fn("Identity.transportOriginRequest")(function* (headers: Headers.Headers, rpc: string) {
	const transport = yield* transportHeaders(headers);
	const request = yield* Effect.serviceOption(HttpServerRequest.HttpServerRequest);
	const { trustedProxy } = yield* HostClientAddress;
	const origin: OriginRequest = {
		headers: transport,
		origin: Headers.get(transport, "origin"),
		remoteAddress: Option.flatMap(request, (value) => value.remoteAddress),
		rpc,
		trustedProxy,
	};
	return origin;
});
