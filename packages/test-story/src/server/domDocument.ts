import * as Effect from "effect/Effect";
import { DOM_WINDOW, freshDomWindow } from "#server/adapters/freshDomWindow.ts";

export function inDom() {
	return typeof Reflect.get(globalThis, DOM_WINDOW) === "function";
}

// The DOM environment keeps one window per worker across its test files, so each story stops the document work and clears what an earlier story left in it.
export const freshDocument = Effect.promise(freshDomWindow);
