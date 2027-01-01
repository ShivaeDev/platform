import { Effect } from "effect";
import { type HttpEffect, HttpServerResponse } from "effect/http";
import { Rpc, type RpcGroup, RpcServer } from "effect/rpc";
import { operationKind } from "@shivaedev/contract/operationKind.ts";
import { rebuildGroup } from "@shivaedev/contract/rebuildGroup.ts";
import { subjectLayers } from "@shivaedev/contract/subjectLayers.ts";
import { RequestTracing } from "@shivaedev/identity/middleware.ts";
import { answersBeforeGoodbye } from "#SocketLine.ts";
import { servedGroup } from "#servedGroup.ts";
import { turnedAway } from "#turnedAway.ts";

export const rpcCacheControl: HttpEffect.PreResponseHandler = (_, response) =>
	Effect.succeed(HttpServerResponse.setHeader(response, "cache-control", "private, no-store"));

export const hostRpc = Effect.fnUntraced(function* <R extends Rpc.Any>(group: RpcGroup.RpcGroup<R>, websocket = false) {
	const served = yield* servedGroup(group, websocket);
	const traced = rebuildGroup(served.group, (middlewares) => [...middlewares.filter(({ key }) => key !== RequestTracing.key), RequestTracing]);
	function mayWrite(tag: string) {
		const rpc = group.requests.get(tag);
		return Rpc.isRpc(rpc) && operationKind(rpc) === "write";
	}
	const options = { onInvalidRequest: yield* turnedAway(traced), onRequest: answersBeforeGoodbye(mayWrite) };
	const handler = websocket ? RpcServer.toHttpEffectWebsocket(traced, options) : RpcServer.toHttpEffect(traced, options);
	return yield* handler.pipe(Effect.provide(served.guards), Effect.provide(subjectLayers(group)));
});
