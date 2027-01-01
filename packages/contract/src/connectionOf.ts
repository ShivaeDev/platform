import { Effect } from "effect";
import type { RpcClientError } from "effect/rpc/RpcClientError";
import type { Reflection } from "#reflection.ts";

export interface ClientConnection {
	readonly opened: Effect.Effect<void>;
	// Whether a command's number travels with it, because the host that takes the command also holds the client's streams.
	readonly piggyback: boolean;
	readonly reflection: Reflection;
	readonly renew: Effect.Effect<void, RpcClientError>;
	readonly renewed: Effect.Effect<void>;
	readonly reopened: Effect.Effect<void>;
	readonly wait: Effect.Effect<void, RpcClientError>;
}

const connections = new WeakMap<object, ClientConnection>();

export function rememberConnection(client: object, connection: ClientConnection): void {
	connections.set(client, connection);
}

export function connectionOf(client: object): Effect.Effect<ClientConnection> {
	const connection = connections.get(client);
	return connection === undefined ? Effect.die(new Error("Only a client made by makeClient has a connection")) : Effect.succeed(connection);
}
