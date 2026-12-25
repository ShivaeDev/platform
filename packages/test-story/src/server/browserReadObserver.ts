import * as Effect from "effect/Effect";
import * as RpcClient from "effect/rpc/RpcClient";
import type * as RpcMessage from "effect/rpc/RpcMessage";
import type { BrowserReadsOptions } from "#server/browserReads.ts";
import { browserSubscriptions } from "#server/browserSubscriptions.ts";

export const browserReadObserver = Effect.fnUntraced(function* (contracts: BrowserReadsOptions["contracts"]) {
	const subscriptionTags = new Set(contracts.map(({ declaration }) => `${declaration.name}.$changes`));
	const tracked = yield* browserSubscriptions;
	return {
		observeProtocol: Effect.gen(function* () {
			const underlying = yield* RpcClient.Protocol;
			const listening = new Map<string, number>();
			const closeClient = Effect.fnUntraced(function* (clientId: number) {
				for (const [key, index] of listening) {
					if (!key.startsWith(`${clientId}:`)) {
						continue;
					}
					yield* tracked.close(index);
					listening.delete(key);
				}
			});
			function record(clientId: number, request: RpcMessage.RequestEncoded) {
				if (subscriptionTags.has(request.tag)) {
					listening.set(`${clientId}:${request.id}`, tracked.open(request.payload, request.tag));
				}
			}
			const observeMessage = Effect.fnUntraced(function* (clientId: number, message: RpcMessage.FromServerEncoded) {
				if (message._tag === "Defect" || message._tag === "ClientProtocolError") {
					yield* closeClient(clientId);
					return;
				}
				const index = "requestId" in message ? listening.get(`${clientId}:${message.requestId}`) : undefined;
				if (index !== undefined) {
					yield* tracked.receive(index, message);
				}
				if (message._tag === "Exit") {
					listening.delete(`${clientId}:${message.requestId}`);
				}
			});
			const protocol: RpcClient.Protocol["Service"] = {
				...underlying,
				run: (clientId, deliver) =>
					underlying
						.run(clientId, (message) => observeMessage(clientId, message).pipe(Effect.andThen(() => deliver(message))))
						.pipe(Effect.ensuring(closeClient(clientId))),
				send: (clientId, request, transferables) =>
					Effect.gen(function* () {
						if (request._tag === "Request") {
							record(clientId, request);
						}
						yield* underlying.send(clientId, request, transferables);
					}),
			};
			return protocol;
		}),
		subscriptions: tracked.subscriptions,
		waitForSubscriptions: tracked.waitForSubscriptions,
	};
});
