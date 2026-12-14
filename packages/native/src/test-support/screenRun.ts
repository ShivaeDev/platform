import { Effect, Exit, Fiber, type Layer, Scope } from "effect";
import type { Root } from "react-dom/client";
import { withLive } from "@shivaedev/test/withLive.ts";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import type { NativeStartFailed } from "#client/NativeStartFailed.ts";

export interface ScreenRun {
	readonly container: HTMLElement;
	readonly root: Root;
	readonly scope: Scope.Closeable;
}

// Only the deadline runs on live time, and the app itself on the story's clock.
const inTime = Effect.fnUntraced(function* <A, E, R>(step: Effect.Effect<A, E, R>) {
	const running = yield* Effect.forkChild(step);
	return yield* withLive(Effect.timeout(Fiber.join(running), "3 seconds"));
}, Effect.orDie);

// Runs an app's phone entry, or what its web entry renders, in a container of its own.
export const openRun = Effect.fnUntraced(function* (
	start: (container: HTMLElement) => Effect.Effect<Root, NativeStartFailed, Scope.Scope>,
	phone: Layer.Layer<never>,
) {
	const container = document.createElement("div");
	document.body.append(container);
	const scope = yield* Scope.make();
	const root = yield* inTime(act(start(container).pipe(Effect.provide(phone), Scope.provide(scope))));
	return { container, root, scope } satisfies ScreenRun;
});

export const closeRun = Effect.fnUntraced(function* ({ container, root, scope }: ScreenRun) {
	yield* act(Effect.sync(() => root.unmount()));
	yield* inTime(Scope.close(scope, Exit.void));
	container.remove();
});
