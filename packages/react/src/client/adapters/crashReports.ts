import type { AnyRouter } from "@tanstack/react-router";
import { reportBrowserError } from "#client/adapters/useBrowserErrors.ts";

const reported = new WeakMap<AnyRouter, string>();

// Each load renders the page on screen several times, so one that keeps failing arrives here several times. It counts once until the viewer moves
// on or asks for another try.
export function reportCrash(router: AnyRouter, error: unknown): void {
	const message = error instanceof Error ? error.message : String(error);
	if (reported.get(router) !== message) {
		reported.set(router, message);
		reportBrowserError("error", error);
	}
}

export function forgetCrash(router: AnyRouter): void {
	reported.delete(router);
}
