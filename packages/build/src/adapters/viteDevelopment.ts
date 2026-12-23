import { join } from "node:path";
import { Effect, Queue } from "effect";
import { createServer, type ViteDevServer } from "vite";
import { settledRounds } from "#adapters/buildPlugin.ts";
import { BuildFailure } from "#BuildFailure.ts";

function failure(cause: unknown) {
	return new BuildFailure({ message: cause instanceof Error ? cause.message : String(cause) });
}

// Vite runs in this process, so the runner knows when a save has reached the generated client.
export const viteDevelopment = Effect.fn("Build.viteDevelopment")(function* () {
	const saved = yield* Queue.unbounded<string>();
	// A change to the Vite configuration replaces the watcher, and the plugin is configured again with the new one.
	let current: ViteDevServer | undefined;
	const server = yield* Effect.acquireRelease(
		Effect.tryPromise({
			catch: failure,
			try: () =>
				createServer({
					plugins: [
						{
							configureServer(configured) {
								current = configured;
								const generated = join(configured.config.root, "src", "generated");
								configured.watcher.on("all", (_event, file) => {
									// The generator reports what it rewrote itself, before the watcher does.
									if (!file.startsWith(generated)) {
										Queue.offerUnsafe(saved, file);
									}
								});
							},
							name: "shivaedev:build-hosts",
						},
					],
				}),
		}),
		(started) => Effect.promise(() => started.close()),
	);
	yield* Effect.tryPromise({ catch: failure, try: () => server.listen() });
	yield* Effect.sync(() => server.printUrls());
	return {
		saved,
		settled: Effect.promise(async () => (current === undefined ? undefined : settledRounds(current))),
		watch: (file: string) => {
			if (!file.startsWith(server.config.root)) {
				current?.watcher.add(file);
			}
		},
	};
});
