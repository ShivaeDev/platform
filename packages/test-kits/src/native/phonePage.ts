import { type Context, Effect, Exit, Layer, Scope, Stream } from "effect";
import type { AppClient } from "@shivaedev/client/ui/connect.ts";
import { PageWatch } from "@shivaedev/client/ui/PageWatch.ts";
import { runningApp } from "@shivaedev/client/ui/runningApp.ts";
import type { NativeFailed } from "@shivaedev/native/client/NativeFailed.ts";
import type { ScreenSignal } from "@shivaedev/test-story/server/screenSignal.ts";
import { connectionActivity } from "#contract/adapters/connectionActivity.ts";
import { everythingIsNear } from "#ui/everythingIsNear.ts";

interface Watched {
	readonly activity: ScreenSignal;
	readonly sync: Effect.Effect<unknown, unknown>;
}

export type PhoneStart = () => Layer.Layer<never, NativeFailed>;

// The app says itself which client it connects.
const opened = Effect.fnUntraced(function* (app: Layer.Layer<never, NativeFailed>) {
	yield* everythingIsNear;
	const watched = yield* connectionActivity({ connect: (client: AppClient) => client });
	const connects: Context.Service.Shape<typeof PageWatch>["onOpen"] = (registry) => {
		const running = registry.get(runningApp);
		if (running !== undefined) {
			watched.app.connect(running.client, registry);
		}
	};
	yield* Layer.build(app).pipe(Effect.provideService(PageWatch, { onConnect: connects, onOpen: connects }));
	return watched;
});

const NOT_CONNECTED = { pending: false };

// The page that the app shows. Each one is a start of its own, with a container, a scope and a client that the next one does not see, while
// `activity` and `sync` follow the one that is open. A start that fails leaves its page as it is, so the next one tries again in it.
export const phonePage = Effect.fn("NativeStory.phonePage")(function* (start: PhoneStart, phone: Layer.Layer<never>) {
	const story = yield* Effect.scope;
	let page: Scope.Closeable | undefined;
	let watched: Watched | undefined;
	const activity: ScreenSignal = Object.assign(
		Stream.suspend(() => watched?.activity ?? Stream.make(NOT_CONNECTED)),
		{ current: Effect.suspend(() => watched?.activity.current ?? Effect.succeed(NOT_CONNECTED)) },
	);
	const shows = Effect.fnUntraced(function* () {
		yield* Effect.acquireRelease(
			Effect.sync(() => document.body.appendChild(Object.assign(document.createElement("div"), { id: "root" }))),
			(added) => Effect.sync(() => added.remove()),
		);
		watched = yield* Effect.provide(opened(start()), phone);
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
