import { Context, Deferred, Effect, Latch } from "effect";
import { RpcClientError } from "effect/rpc/RpcClientError";
import { SocketOpenError } from "effect/socket/Socket";

export const connectionReadiness = Effect.gen(function* () {
	const ready = yield* Latch.make(true);
	let answered = false;
	let drop: Effect.Effect<unknown> = Effect.void;
	let renewal = yield* Deferred.make<void>();
	const wait = Effect.suspend(() =>
		ready.await.pipe(
			Effect.timeoutOrElse({
				duration: "10 seconds",
				orElse: () => Effect.fail(new RpcClientError({ reason: new SocketOpenError({ cause: "Waiting for a live connection", kind: "Timeout" }) })),
			}),
		),
	);
	return {
		answered: () => {
			answered = true;
		},
		close: Effect.asVoid(ready.close),
		dropsWith: (dropped: Effect.Effect<unknown>) => {
			drop = dropped;
		},
		isReady: () => ready.isOpen(),
		open: Effect.asVoid(ready.open),
		// The server knows a connection by the session it was opened with, so a new session needs a new connection.
		renew: Effect.suspend(() => drop).pipe(
			Effect.andThen(wait),
			Effect.andThen(Deferred.make<void>()),
			Effect.flatMap((next) => {
				const renewed = renewal;
				renewal = next;
				return Deferred.succeed(renewed, undefined);
			}),
		),
		renewed: Effect.suspend(() => Deferred.await(renewal)),
		// A subscription that failed on an open connection has nothing to wait for here.
		reopened: Effect.suspend(() => (ready.isOpen() ? Effect.never : ready.await)),
		takeAnswered: () => {
			const taken = answered;
			answered = false;
			return taken;
		},
		wait,
	};
});

export class ConnectionReadiness extends Context.Service<ConnectionReadiness, Effect.Success<typeof connectionReadiness>>()(
	"@shivaedev/contract/ConnectionReadiness",
) {}

export interface ClientConnection {
	readonly renew: Effect.Effect<unknown, RpcClientError>;
	readonly renewed: Effect.Effect<void>;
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

export function renewConnection(client: object) {
	return clientConnections.get(client)?.renew ?? Effect.void;
}

export function connectionRenewed(client: object) {
	return clientConnections.get(client)?.renewed ?? Effect.never;
}
