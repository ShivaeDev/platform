import { layerWebSocket } from "@effect/platform-node/NodeSocket";
import { Effect, Layer } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { RpcClient, RpcSerialization } from "effect/rpc";
import * as TestClock from "effect/testing/TestClock";
import { Api } from "#test/app/api.ts";
import type { Host } from "#test/app/host.ts";

export function authRequest(host: Host, path: string, headers: Readonly<Record<string, string>>, body?: unknown) {
	return Effect.promise(async (signal) => {
		const response = await fetch(`${host.baseUrl}/api/auth/${path}`, {
			...(body === undefined ? {} : { body: JSON.stringify(body), method: "POST" }),
			credentials: "omit",
			headers: { ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers },
			redirect: "manual",
			signal,
		});
		return { body: await response.text(), headers: response.headers, status: response.status };
	});
}

export function client(host: Host, headers: Readonly<Record<string, string>>, transport: "HTTP" | "socket" = "HTTP") {
	const protocol =
		transport === "socket"
			? RpcClient.layerProtocolSocket().pipe(
					Layer.provide([layerWebSocket(`${host.baseUrl.replace(/^http/u, "ws")}/rpc`, { headers }), RpcSerialization.layerNdjson]),
				)
			: RpcClient.layerProtocolHttp({
					transformClient: (http) => HttpClient.mapRequest(http, HttpClientRequest.setHeaders(headers)),
					url: `${host.baseUrl}/rpc`,
				}).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson]));
	// The client's socket pings on its own clock, so a story that moves the host's time leaves the connection alive.
	return Effect.flatMap(TestClock.withLive(Layer.build(protocol)), (services) =>
		RpcClient.make(Api, { flatten: true }).pipe(Effect.provideContext(services)),
	);
}
