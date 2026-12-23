import { Effect, Layer, type Schema, Stream } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { ReadRecorder } from "@shivaedev/changes/readRecorder.ts";
import { changesHandlerLayer } from "@shivaedev/contract/changesHandlerLayer.ts";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import { subscribe as subscribeQueries } from "@shivaedev/contract/live-server/subscribe.ts";
import { authorizeReads, CurrentViewer } from "@shivaedev/contract/readPolicy.ts";
import type { QueryReference, QueryRequest } from "@shivaedev/contract/serverMetadata.ts";
import { syncClient } from "@shivaedev/contract/syncHeader.ts";
import { resolveChanges } from "@shivaedev/identity/server/resolveChanges.ts";
import { RequestServicesLayer } from "#requestServices.ts";

type ServedRpc = Rpc.Rpc<string, Schema.Codec<{ readonly queries: readonly QueryReference[] }>, Schema.Top, Schema.Unknown>;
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
	return Layer.unwrap(initializeHostChanges(group));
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
		const viewer = yield* CurrentViewer;
		const result = handler(payload, { ...options });
		if (!Effect.isEffect(result)) {
			return yield* Effect.die(new Error(`Query ${tag} must return an Effect`));
		}
		// Permission changes refresh nothing live, so only the handler's reads record keys, never the read policy's.
		const recorder = yield* ReadRecorder;
		return yield* authorizeReads(Effect.provideService(result, ReadRecorder, recorder), { payload, rpc }, viewer).pipe(
			Effect.provideService(ReadRecorder, ReadRecorder.defaultValue()),
		);
	});
}

const initializeHostChanges = Effect.fnUntraced(function* (group: RpcGroup.RpcGroup<ServedRpc>) {
	const changes = yield* LiveServer;
	function subscribe(rpc: Rpc.AnyWithProps, queries: readonly QueryReference[], options: HandlerOptions) {
		return Stream.unwrap(
			Effect.gen(function* () {
				const requestServices = Layer.fresh((yield* RequestServicesLayer).requestLayer);
				const resolved = yield* resolveChanges(rpc, queries);
				const subscription = { ...resolved, authorized: Effect.provide(resolved.authorized, requestServices) };
				const rerun = rerunQuery(group, options);
				function read(query: Parameters<typeof rerun>[0]) {
					return Effect.provide(rerun(query), requestServices);
				}
				type Failure = Effect.Error<typeof subscription.authorized | ReturnType<typeof read>>;
				const pending = subscribeQueries<Failure, Effect.Services<ReturnType<typeof read>>>(
					{ ...subscription, syncClient: syncClient(options.headers) },
					read,
				);
				return Stream.unwrap(pending.pipe(Effect.provideService(LiveServer, changes)));
			}),
		);
	}

	return changesHandlerLayer(
		group,
		(rpc) =>
			({ queries }: { readonly queries: readonly QueryReference[] }, options: HandlerOptions) =>
				subscribe(rpc, queries, options),
	);
});
