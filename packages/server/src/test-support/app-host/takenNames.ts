import { Effect, Layer, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { Rpc, RpcClient, RpcGroup, RpcSerialization } from "effect/rpc";
import { Conflict } from "@shivaedev/errors/taxonomy.ts";
import { rpcHandlers } from "#rpcHandlers.ts";

export const Names = RpcGroup.make(Rpc.make("takeName", { error: Conflict, success: Schema.Void }));
export const nameHandlers = rpcHandlers(Names, { takeName: () => Effect.fail(new Conflict({ message: "Name is taken" })) });

export function takeName(url: string) {
	const protocol = RpcClient.layerProtocolHttp({ url: `${url}/rpc` }).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson]));
	return Effect.gen(function* () {
		const client = yield* RpcClient.make(Names);
		return yield* client
			.takeName()
			.pipe(Effect.match({ onFailure: ({ _tag, message }) => ({ _tag, message }), onSuccess: () => "succeeded instead of failing" }));
	}).pipe(Effect.provide(protocol), Effect.scoped);
}
