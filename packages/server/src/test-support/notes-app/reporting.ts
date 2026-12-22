import type { BrowserErrorOptions } from "#browserErrorRoute.ts";
import { type CollectorOptions, receivesTraces } from "#test/app-host/collector.ts";
import { notesApp } from "#test/notes-app/story.ts";

export function traced(options: CollectorOptions = {}) {
	return notesApp.trait("configured", "a collector receives the app's traces", ({ first }) => receivesTraces(first, options));
}

export function takesPageErrors(options: BrowserErrorOptions) {
	return notesApp.trait("configured", `the app takes the errors of its pages with ${JSON.stringify(options)}`, ({ first }) => {
		first.browserErrors = options;
	});
}

export const takesPageTraces = notesApp.trait("configured", "the app passes the traces of its pages on", ({ first }) => {
	first.browserTraces = true;
});
