import { Effect, Layer, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { Rpc, RpcClient, RpcGroup, RpcSerialization } from "effect/rpc";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { rpcHandlers } from "#rpcHandlers.ts";

export const Ping = RpcGroup.make(Rpc.make("ping", { success: Schema.String })).middleware(MaybeAuthenticated);
export const pingHandlers = rpcHandlers(Ping, { ping: () => Effect.succeed("pong") });

export function ping(url: string) {
	const protocol = RpcClient.layerProtocolHttp({ url }).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson]));
	return Effect.runPromise(
		RpcClient.make(Ping).pipe(
			Effect.flatMap((client) => client.ping()),
			Effect.provide(protocol),
			Effect.scoped,
		),
	);
}
