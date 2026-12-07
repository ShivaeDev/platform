import { Effect, PubSub, Stream } from "effect";
import {
	type ActiveClient,
	activityScreenSignal,
	type ClientActivityState,
	type ConnectionStatus,
	clientActivity,
	isClientSettled,
} from "@shivaedev/contract/clientActivity.ts";

const NO_CONNECTION: { readonly connectionStatus: ConnectionStatus; readonly pending: boolean } = {
	connectionStatus: "waiting-for-connection",
	pending: false,
};

// An app connects inside its session boundary, synchronously while React renders, and again for each new session, so the signal follows whichever connection it made last.
export const connectionActivity = Effect.fnUntraced(function* <
	TArgs extends readonly unknown[],
	TConnection extends ActiveClient,
	TApp extends object,
>(app: TApp & { readonly connect: (...args: TArgs) => TConnection }) {
	const connections = yield* PubSub.unbounded<ActiveClient>({ replay: 1 });
	let latest: ActiveClient | undefined;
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
		app: {
			...app,
			connect: (...args: TArgs): TConnection => {
				const connection = app.connect(...args);
				latest = connection;
				PubSub.publishUnsafe(connections, connection);
				return connection;
			},
		},
	};
});
