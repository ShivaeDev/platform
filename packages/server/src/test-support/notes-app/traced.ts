import { type CollectorOptions, receivesTraces } from "#test/app-host/collector.ts";
import { notesApp } from "#test/notes-app/story.ts";

export function traced(options: CollectorOptions = {}) {
	return notesApp.trait("configured", "a collector receives the app's traces", ({ first }) => receivesTraces(first, options));
}
