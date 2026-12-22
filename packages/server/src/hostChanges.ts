import { Effect, Layer, Option, type Schema, Stream } from "effect";
import { Headers } from "effect/http";
import type { Rpc, RpcGroup } from "effect/rpc";
import { changesHandlerLayer } from "@shivaedev/contract/changesHandlerLayer.ts";
import { compareQueries } from "@shivaedev/contract/compareQueries.ts";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import { subscribe as subscribeQueries } from "@shivaedev/contract/live-server/subscribe.ts";
import { CurrentViewer, type Viewer } from "@shivaedev/contract/readPolicy.ts";
import type { QueryReference } from "@shivaedev/contract/serverMetadata.ts";
import { syncClient } from "@shivaedev/contract/syncHeader.ts";
import { currentSessionContext } from "@shivaedev/identity/server/currentSessionContext.ts";
import { recheckSession } from "@shivaedev/identity/server/recheckSession.ts";
import { resolveChanges } from "@shivaedev/identity/server/resolveChanges.ts";
import { revalidateStream } from "@shivaedev/identity/server/revalidateStream.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { RequestServicesLayer } from "#requestServices.ts";
import { rerunQuery } from "#rerunQuery.ts";

type ServedRpc = Rpc.Rpc<string, Schema.Codec<{ readonly queries: readonly QueryReference[] }>, Schema.Top, Schema.Unknown>;

export function hostChanges<R extends Rpc.Any>(
	group: RpcGroup.RpcGroup<R>,
): Layer.Layer<
	Rpc.ToHandler<Extract<R, { readonly _tag: `${string}.$changes` }>>,
	never,
	| Rpc.ExtractRequires<Extract<R, { readonly _tag: `${string}.$changes` }>, `${string}.$changes`>
	| Rpc.ToHandler<Exclude<R, { readonly _tag: `${string}.$changes` }>>
>;
export function hostChanges(group: RpcGroup.RpcGroup<ServedRpc>) {
	return Layer.unwrap(initializeHostChanges(group));
}

const initializeHostChanges = Effect.fnUntraced(function* (group: RpcGroup.RpcGroup<ServedRpc>) {
	const changes = yield* Effect.serviceOption(LiveServer);
	const sessions = yield* Effect.serviceOption(SessionPolicy);
	function subscribe(rpc: Rpc.AnyWithProps, queries: readonly QueryReference[], options: Parameters<Rpc.Handler<string>["handler"]>[1]) {
		return Stream.unwrap(
			Effect.gen(function* () {
				const requestServices = Layer.fresh((yield* RequestServicesLayer).requestLayer);
				const resolved = yield* resolveChanges(rpc, queries);
				const subscription = {
					...resolved,
					authorized: Effect.provide(resolved.authorized, requestServices),
					...(resolved.readScopes === undefined ? {} : { readScopes: Effect.provide(resolved.readScopes, requestServices) }),
				};
				const viewer = yield* CurrentViewer;
				const refresh = refreshSession(viewer, rpc._tag);
				const rerun = rerunQuery(group, options);
				function read(query: Parameters<typeof rerun>[0]) {
					return Effect.provide(rerun(query), requestServices);
				}
				type Failure = Effect.Error<typeof subscription.authorized | typeof refresh | ReturnType<typeof read>>;
				const pending = subscribeQueries<Failure, Effect.Services<ReturnType<typeof read>>>(
					{ ...subscription, refresh, syncClient: syncClient(options.headers) },
					read,
				);
				const stream = Option.isSome(changes)
					? Stream.unwrap(pending.pipe(Effect.provideService(LiveServer, changes.value)))
					: Stream.concat(
							Stream.fromEffect(compareQueries(subscription, read)({ _tag: "Resync" })).pipe(Stream.flatMap(Stream.fromIterable)),
							Stream.never,
						);
				if (Option.isNone(sessions) || Option.isNone(viewer)) {
					return stream;
				}
				const revalidation = Effect.never.pipe(
					revalidateStream(rpc, viewer.value.id, recheckSession(Headers.empty, rpc._tag)),
					Effect.provideService(SessionPolicy, sessions.value),
				);
				return Stream.interruptWhen(stream, revalidation);
			}),
		);
	}

	function refreshSession(viewer: Option.Option<Viewer>, tag: string) {
		if (Option.isNone(sessions) || Option.isNone(viewer)) {
			return Effect.context<never>();
		}
		return currentSessionContext(viewer.value.id, recheckSession(Headers.empty, tag)).pipe(Effect.provideService(SessionPolicy, sessions.value));
	}

	return changesHandlerLayer(
		group,
		(rpc) =>
			({ queries }: { readonly queries: readonly QueryReference[] }, options: Parameters<Rpc.Handler<string>["handler"]>[1]) =>
				subscribe(rpc, queries, options),
	);
});
