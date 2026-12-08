import { Effect, PubSub, Stream } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import {
	type ActiveClient,
	activityScreenSignal,
	type ClientActivityState,
	type ConnectionStatus,
	clientActivity,
	isClientSettled,
} from "@shivaedev/contract/clientActivity.ts";
import { screenSync } from "@shivaedev/contract/screenSync.ts";

const NO_CONNECTION: { readonly connectionStatus: ConnectionStatus; readonly pending: boolean } = {
	connectionStatus: "waiting-for-connection",
	pending: false,
};

type ConnectingApp<TSession, TConnection, TApp, TClient, TRuntimeError, TError> = TApp & {
	readonly connect: (
		session: TSession,
		registry: AtomRegistry.AtomRegistry,
	) => TConnection & { readonly runtime: Atom.AtomRuntime<TClient, TRuntimeError>; readonly sync: Effect.Effect<void, TError, TClient> };
};

function recorded<TSession, TConnection, TApp, TClient, TRuntimeError, TError>(
	app: ConnectingApp<TSession, TConnection, TApp, TClient, TRuntimeError, TError>,
	record: (connection: TConnection, sync: Effect.Effect<void, TError | TRuntimeError>) => void,
) {
	return {
		...app,
		connect: (session: TSession, registry: AtomRegistry.AtomRegistry): TConnection => {
			const connection = app.connect(session, registry);
			record(connection, screenSync(connection, registry));
			return connection;
		},
	};
}

// An app connects inside its session boundary, synchronously while React renders, and again for each new session, so the signal and the sync follow whichever connection it made last.
export const connectionActivity = Effect.fnUntraced(function* <
	TSession,
	TConnection extends ActiveClient,
	TApp extends object,
	TClient,
	TRuntimeError,
	TError,
>(app: ConnectingApp<TSession, TConnection, TApp, TClient, TRuntimeError, TError>) {
	const connections = yield* PubSub.unbounded<ActiveClient>({ replay: 1 });
	let latest: ActiveClient | undefined;
	let synced: Effect.Effect<void, TError | TRuntimeError> = Effect.void;
	function signalOf(connection: ActiveClient, settled: (state: ClientActivityState) => boolean) {
		return activityScreenSignal(clientActivity(connection), settled);
	}
	return {
		activity: (settled: (state: ClientActivityState) => boolean = isClientSettled) => {
			const followed = Stream.switchMap(Stream.fromPubSub(connections), (connection) => signalOf(connection, settled));
			return Object.assign(
				Stream.suspend(() => (latest === undefined ? Stream.concat(Stream.make(NO_CONNECTION), followed) : followed)),
				{ current: Effect.suspend(() => (latest === undefined ? Effect.succeed(NO_CONNECTION) : signalOf(latest, settled).current)) },
			);
		},
		app: recorded(app, (connection, sync) => {
			latest = connection;
			synced = sync;
			PubSub.publishUnsafe(connections, connection);
		}),
		// Before the app connects there is no live query to reflect a change, so the sync completes at once.
		sync: Effect.suspend(() => synced),
	};
});
