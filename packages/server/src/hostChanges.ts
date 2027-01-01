import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import { Effect, Layer, type Schema, Stream } from "effect";
import { Digest } from "effect/crypto";
import { Rpc, RpcGroup } from "effect/rpc";
import { ReadRecorder } from "@shivaedev/changes/readRecorder.ts";
import { changesHandlerLayer } from "@shivaedev/contract/changesHandlerLayer.ts";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import { subscribe } from "@shivaedev/contract/live-server/subscribe.ts";
import { authorizeReads } from "@shivaedev/contract/readPolicy.ts";
import type { QueryReference, QueryRequest } from "@shivaedev/contract/serverMetadata.ts";
import { syncClient } from "@shivaedev/contract/syncHeader.ts";
import { resolveChanges } from "@shivaedev/identity/server/resolveChanges.ts";

type ServedRpc = Rpc.Rpc<string, Schema.Codec<{ readonly queries: readonly [QueryReference] }>, Schema.Top, Schema.Unknown>;
type HandlerOptions = Parameters<Rpc.Handler<string>["handler"]>[1];

export function hostChanges<R extends Rpc.Any>(
	group: RpcGroup.RpcGroup<R>,
): Layer.Layer<
	Rpc.ToHandler<Extract<R, { readonly _tag: `${string}.$changes` }>>,
	never,
	| Rpc.ExtractRequires<Extract<R, { readonly _tag: `${string}.$changes` }>, `${string}.$changes`>
	| Rpc.ToHandler<Exclude<R, { readonly _tag: `${string}.$changes` }>>
	| typeof LiveServer.Identifier
>;
export function hostChanges(group: RpcGroup.RpcGroup<ServedRpc>) {
	return Layer.unwrap(initializeHostChanges(group)).pipe(Layer.provide(NodeCrypto.layerDigest));
}

function rerunQuery(group: RpcGroup.RpcGroup<ServedRpc>, options: HandlerOptions) {
	const prefix = options.rpc._tag.slice(0, -"$changes".length);
	return Effect.fnUntraced(function* ({ payload, query }: QueryRequest) {
		const tag = `${prefix}${query.name}`;
		const rpc = group.requests.get(tag);
		if (!Rpc.isRpc(rpc)) {
			return yield* Effect.die(new Error(`Unknown query: ${tag}`));
		}
		const handler = yield* RpcGroup.make(rpc).accessHandler(tag);
		const result = handler(payload, { ...options });
		if (!Effect.isEffect(result)) {
			return yield* Effect.die(new Error(`Query ${tag} must return an Effect`));
		}
		// Permission changes refresh nothing live, so only the handler's reads record keys, never the read policy's.
		const recorder = yield* ReadRecorder;
		return yield* authorizeReads(Effect.provideService(result, ReadRecorder, recorder), { payload, rpc }).pipe(
			Effect.provideService(ReadRecorder, ReadRecorder.defaultValue()),
		);
	});
}

const initializeHostChanges = Effect.fnUntraced(function* (group: RpcGroup.RpcGroup<ServedRpc>) {
	const changes = yield* LiveServer;
	const digest = yield* Digest.Digest;
	function open(rpc: Rpc.AnyWithProps, query: QueryReference, options: HandlerOptions) {
		return Stream.unwrap(
			Effect.map(resolveChanges(rpc, query), (subscription) =>
				subscribe({ ...subscription, syncClient: syncClient(options.headers) }, rerunQuery(group, options)),
			),
		).pipe(Stream.provideService(LiveServer, changes), Stream.provideService(Digest.Digest, digest));
	}

	return changesHandlerLayer(
		group,
		(rpc) =>
			({ queries: [query] }: { readonly queries: readonly [QueryReference] }, options: HandlerOptions) =>
				open(rpc, query, options),
	);
});
