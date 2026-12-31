import { Effect, Stream, SubscriptionRef } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import {
	type ActiveClient,
	type ClientActivityState,
	type ConnectionStatus,
	clientActivity,
	isClientIdle,
	isClientSettled,
} from "@shivaedev/contract/clientActivity.ts";
import { screenSync } from "@shivaedev/contract/screenSync.ts";
import type { AppConnection } from "#client/app.ts";
import { type HostCall, isAccountCall, type StoreFaults } from "#test/notes/storeFaults.ts";

const NO_CONNECTION = { pending: false };

// A call the server holds never ends by itself, so a screen with nothing else on the wire has settled around it. So has one without a connection.
function working(state: ClientActivityState, calls: ReadonlyMap<HostCall, unknown>) {
	if (state.connectionStatus !== "live") {
		return NO_CONNECTION;
	}
	const held = [...calls.keys()].filter((call) => !isAccountCall(call)).length;
	return { pending: held === 0 ? !(isClientSettled(state) && isClientIdle(state)) : state.rpcCalls > held };
}

interface Connection extends ActiveClient, Pick<AppConnection, "runtime" | "sync"> {}

export const screenWork = Effect.fnUntraced(function* ({ held }: Pick<StoreFaults, "held">) {
	const latest = yield* SubscriptionRef.make<{ readonly connection: Connection; readonly registry: AtomRegistry.AtomRegistry } | undefined>(
		undefined,
	);
	const activity = Stream.switchMap(SubscriptionRef.changes(latest), (made) =>
		made === undefined
			? Stream.make(NO_CONNECTION)
			: Stream.zipLatestWith(clientActivity(made.connection), SubscriptionRef.changes(held), (state, calls) => working(state, calls)),
	);
	const current = Effect.gen(function* () {
		const made = yield* SubscriptionRef.get(latest);
		return made === undefined ? NO_CONNECTION : working(yield* clientActivity(made.connection).current, yield* SubscriptionRef.get(held));
	});
	// The registry forgets what a page read some time after it left the screen, in the order the pages left. A page of this moment goes last.
	const forgetsLeftPages = Effect.flatMap(SubscriptionRef.get(latest), (made) =>
		made === undefined
			? Effect.void
			: Effect.callback<void>((resume) => {
					const page = Atom.make((get) => get.addFinalizer(() => resume(Effect.void)));
					made.registry.mount(page)();
				}),
	);
	return {
		activity: Object.assign(activity, { current }),
		connected: (connection: Connection, registry: AtomRegistry.AtomRegistry) => Effect.runSync(SubscriptionRef.set(latest, { connection, registry })),
		connectionStatus: Effect.flatMap(SubscriptionRef.get(latest), (made) =>
			made === undefined ? Effect.succeed("live") : Effect.map(clientActivity(made.connection).current, (state) => state.connectionStatus),
		),
		disconnected: (registry: AtomRegistry.AtomRegistry) =>
			Effect.runSync(SubscriptionRef.update(latest, (made) => (made?.registry === registry ? undefined : made))),
		forgetsLeftPages,
		isConnected: () => SubscriptionRef.getUnsafe(latest) !== undefined,
		isNot: (status: ConnectionStatus) =>
			Stream.switchMap(SubscriptionRef.changes(latest), (made) =>
				made === undefined ? Stream.make(false) : Stream.map(clientActivity(made.connection), ({ connectionStatus }) => connectionStatus !== status),
			),
		sync: Effect.flatMap(SubscriptionRef.get(latest), (made) => (made === undefined ? Effect.void : screenSync(made.connection, made.registry))),
	};
});

export type ScreenWork = Effect.Success<ReturnType<typeof screenWork>>;
