import { type StartedHostOptions, startedHost } from "@shivaedev/test-kits/host/started.ts";
import { startedWorker } from "@shivaedev/test-kits/host/startedWorker.ts";
import type { StoryProcessOptions } from "@shivaedev/test-kits/host/storyProcess.ts";
import { app } from "#server/app.ts";
import { web } from "#server/web.ts";

export function startHost(options?: StartedHostOptions) {
	return startedHost(app, web, options);
}

export function startWorker(options?: StoryProcessOptions) {
	return startedWorker(app, options);
}
