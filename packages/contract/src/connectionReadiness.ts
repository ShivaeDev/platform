import { Context, Effect, Latch } from "effect";
import { RpcClientError } from "effect/rpc/RpcClientError";
import { SocketOpenError } from "effect/socket/Socket";

export const connectionReadiness = Effect.gen(function* () {
	const ready = yield* Latch.make(true);
	let answered = false;
	return {
		answered: () => {
			answered = true;
		},
		close: Effect.asVoid(ready.close),
		isReady: () => ready.isOpen(),
		open: Effect.asVoid(ready.open),
		// A subscription that failed on an open connection has nothing to wait for here.
		reopened: Effect.suspend(() => (ready.isOpen() ? Effect.never : ready.await)),
		takeAnswered: () => {
			const taken = answered;
			answered = false;
			return taken;
		},
		wait: Effect.suspend(() =>
			ready.await.pipe(
				Effect.timeoutOrElse({
					duration: "10 seconds",
					orElse: () => Effect.fail(new RpcClientError({ reason: new SocketOpenError({ cause: "Waiting for a live connection", kind: "Timeout" }) })),
				}),
			),
		),
	};
});

export class ConnectionReadiness extends Context.Service<ConnectionReadiness, Effect.Success<typeof connectionReadiness>>()(
	"@shivaedev/contract/ConnectionReadiness",
) {}

export interface ClientConnection {
	readonly reopened: Effect.Effect<void>;
	readonly wait: Effect.Effect<void, RpcClientError>;
}

export const clientConnections = new WeakMap<object, ClientConnection>();

export function waitForConnection(client: object) {
	return clientConnections.get(client)?.wait ?? Effect.void;
}

export function connectionReopened(client: object) {
	return clientConnections.get(client)?.reopened ?? Effect.never;
}
