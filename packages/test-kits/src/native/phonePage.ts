import { Effect, Exit, type Layer, Scope, Stream } from "effect";
import type { NativeStartFailed } from "@shivaedev/native/client/NativeStartFailed.ts";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import type { ScreenSignal } from "@shivaedev/test-story/server/screenSignal.ts";

interface PageRoot {
	readonly unmount: () => void;
}

type Start<TArguments extends readonly unknown[]> = (
	container: HTMLElement,
	...client: TArguments
) => Effect.Effect<PageRoot, NativeStartFailed, Scope.Scope>;

interface WatchedClient<TClient> {
	readonly activity: ScreenSignal;
	readonly app: TClient;
	readonly sync: Effect.Effect<unknown, unknown>;
}

export interface ConnectedStart<TClient> {
	readonly client: () => Effect.Effect<WatchedClient<TClient>>;
	readonly start: Start<[client: TClient]>;
}

export interface UnconnectedStart {
	readonly client?: undefined;
	readonly start: Start<[]>;
}

const NOT_CONNECTED = { pending: false };

const connected = Effect.fnUntraced(function* <TClient>(options: ConnectedStart<TClient> | UnconnectedStart) {
	if (options.client === undefined) {
		return { start: options.start, watched: undefined };
	}
	const watched = yield* options.client();
	return { start: (container: HTMLElement) => options.start(container, watched.app), watched };
});

// The page that the app shows. Each one is a start of its own, with a container, a scope and a client that the next one does not see, while
// `activity` and `sync` follow the one that is open. A start that fails leaves its page as it is, so the next one tries again in it.
export const phonePage = Effect.fn("NativeStory.phonePage")(function* <TClient>(
	options: ConnectedStart<TClient> | UnconnectedStart,
	phone: Layer.Layer<never>,
) {
	const story = yield* Effect.scope;
	let page: Scope.Closeable | undefined;
	let watched: WatchedClient<unknown> | undefined;
	const activity: ScreenSignal = Object.assign(
		Stream.suspend(() => watched?.activity ?? Stream.make(NOT_CONNECTED)),
		{ current: Effect.suspend(() => watched?.activity.current ?? Effect.succeed(NOT_CONNECTED)) },
	);
	const shows = Effect.fnUntraced(function* () {
		const container = yield* Effect.acquireRelease(
			Effect.sync(() => document.body.appendChild(document.createElement("div"))),
			(added) => Effect.sync(() => added.remove()),
		);
		const connection = yield* connected(options);
		const root = yield* act(connection.start(container).pipe(Effect.provide(phone)));
		yield* Effect.addFinalizer(() => act(Effect.sync(() => root.unmount())));
		watched = connection.watched;
	});
	return {
		activity,
		ends: Effect.fnUntraced(function* () {
			const ending = page;
			page = undefined;
			watched = undefined;
			if (ending !== undefined) {
				yield* Scope.close(ending, Exit.void);
			}
		}),
		starts: Effect.fnUntraced(function* () {
			page ??= yield* Scope.fork(story);
			yield* Scope.provide(shows(), page);
		}),
		sync: Effect.suspend(() => watched?.sync ?? Effect.void),
	};
});
