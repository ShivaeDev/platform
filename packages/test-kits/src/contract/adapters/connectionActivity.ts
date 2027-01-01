import { Cause, Effect, PubSub, Stream } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { type ActiveClient, activityScreenSignal, type ConnectionStatus, clientActivity } from "@shivaedev/contract/clientActivity.ts";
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
	record: (connection: TConnection, sync: Effect.Effect<void, TError | TRuntimeError>) => () => void,
) {
	return {
		...app,
		connect: (session: TSession, registry: AtomRegistry.AtomRegistry): TConnection => {
			const connection = app.connect(session, registry);
			const ended = record(connection, screenSync(connection, registry));
			registry.mount(Atom.make((get) => get.addFinalizer(ended)));
			return connection;
		},
	};
}

function clientSignal(connection: ActiveClient) {
	return activityScreenSignal(clientActivity(connection));
}

// An app connects inside its session boundary, synchronously while React renders, and again for each new session, so the signal and the sync follow whichever connection it made last.
export const connectionActivity = Effect.fnUntraced(function* <
	TSession,
	TConnection extends ActiveClient,
	TApp extends object,
	TClient,
	TRuntimeError,
	TError,
>(
	app: ConnectingApp<TSession, TConnection, TApp, TClient, TRuntimeError, TError>,
	signalOf: (connection: ActiveClient) => ReturnType<typeof activityScreenSignal> = clientSignal,
) {
	const connections = yield* PubSub.unbounded<ActiveClient>({ replay: 1 });
	let latest: ActiveClient | undefined;
	let synced: Effect.Effect<void, TError | TRuntimeError> = Effect.void;
	// Without a connection there is no live query to reflect a change, so the sync completes at once. A session that ends interrupts its sync, often
	// a moment before the app lets go of the connection, and the screen then shows what came after it.
	const shownNow: Effect.Effect<void, TError | TRuntimeError> = Effect.suspend(() => synced).pipe(
		Effect.catchCauseIf(Cause.hasInterruptsOnly, () => Effect.andThen(Effect.yieldNow, shownNow)),
	);
	const followed = Stream.switchMap(Stream.fromPubSub(connections), signalOf);
	const states = Stream.suspend(() => (latest === undefined ? Stream.concat(Stream.make(NO_CONNECTION), followed) : followed));
	return {
		activity: Object.assign(states, {
			current: Effect.suspend(() => (latest === undefined ? Effect.succeed(NO_CONNECTION) : signalOf(latest).current)),
		}),
		app: recorded(app, (connection, sync) => {
			latest = connection;
			synced = sync;
			PubSub.publishUnsafe(connections, connection);
			return () => {
				synced = synced === sync ? Effect.void : synced;
			};
		}),
		sync: shownNow,
	};
});
