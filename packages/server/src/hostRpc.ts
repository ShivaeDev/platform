import { Effect } from "effect";
import { type HttpEffect, HttpServerResponse } from "effect/http";
import { Rpc, type RpcGroup, RpcServer } from "effect/rpc";
import { operationKind } from "@shivaedev/contract/operationKind.ts";
import { subjectLayers } from "@shivaedev/contract/subjectLayers.ts";
import { answersBeforeGoodbye } from "#SocketLine.ts";
import { type servedGroup, servedGuards } from "#servedGroup.ts";
import { turnedAway } from "#turnedAway.ts";

export const rpcCacheControl: HttpEffect.PreResponseHandler = (_, response) =>
	Effect.succeed(HttpServerResponse.setHeader(response, "cache-control", "private, no-store"));

export const hostRpc = Effect.fnUntraced(function* <R extends Rpc.Any>(
	group: RpcGroup.RpcGroup<R>,
	served: ReturnType<typeof servedGroup<R>>,
	websocket: boolean,
) {
	function mayWrite(tag: string) {
		const rpc = group.requests.get(tag);
		return Rpc.isRpc(rpc) && operationKind(rpc) === "write";
	}
	const options = { onInvalidRequest: yield* turnedAway(served), onRequest: answersBeforeGoodbye(mayWrite) };
	const handler = websocket ? RpcServer.toHttpEffectWebsocket(served, options) : RpcServer.toHttpEffect(served, options);
	return yield* handler.pipe(Effect.provide(servedGuards(websocket)), Effect.provide(subjectLayers(group)));
});
