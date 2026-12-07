import { Effect } from "effect";
import type { RootOptions } from "react-dom/client";
import type { ClientActivityState } from "@shivaedev/contract/clientActivity.ts";
import { browserSessionMemory } from "@shivaedev/identity/client/adapters/browserSessionMemory.ts";
import { forgetSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { type Rendered, render } from "@shivaedev/test-story/client/adapters/react.ts";
import type { ScreenDriverOptions } from "@shivaedev/test-story/server/screenDriver.ts";
import type { ScreenSignal } from "@shivaedev/test-story/server/screenSignal.ts";

export interface ScreenSurface {
	activity?: (settled?: (state: ClientActivityState) => boolean) => ScreenSignal;
	pending?: () => boolean;
	transport?: ScreenDriverOptions["transport"];
	view: Rendered | undefined;
}

export const acquireScreen = Effect.fn("ScreenStory.acquireScreen")(function* (engine: ScreenSurface, options?: RootOptions) {
	Object.assign(globalThis, { "IS_REACT_ACT_ENVIRONMENT": true });
	engine.view = yield* Effect.acquireRelease(
		Effect.promise(() => render(null, options)),
		(view) => Effect.promise(view.unmount).pipe(Effect.andThen(Effect.provide(forgetSession, browserSessionMemory))),
	);
	return engine.view;
});

export function screenView(engine: ScreenSurface) {
	if (engine.view === undefined) {
		throw new Error("No screen is open; give the story a screen trait");
	}
	return engine.view;
}
