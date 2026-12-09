import * as Effect from "effect/Effect";
import { DOM_WINDOW, freshDomWindow, resetReactContexts } from "#server/adapters/freshDomWindow.ts";

export function inDom() {
	return typeof Reflect.get(globalThis, DOM_WINDOW) === "function";
}

// The DOM environment keeps one window per worker across its test files, so each story stops the document work and clears what an earlier story left in it.
export const freshDocument = Effect.promise(freshDomWindow);

// A browser never shares React with the server that rendered its page, so a kit that renders the server's markup in the story's process resets
// the contexts that render marked before the browser side renders.
export function inServerRender<A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> {
	return Effect.ensuring(effect, Effect.sync(resetReactContexts));
}
