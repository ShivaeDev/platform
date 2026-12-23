import { join } from "node:path";
import { Effect, Queue } from "effect";
import { createServer, type Plugin, type ViteDevServer } from "vite";
import { settledRounds } from "#adapters/buildPlugin.ts";
import { BuildFailure } from "#BuildFailure.ts";

function failure(cause: unknown) {
	return new BuildFailure({ message: cause instanceof Error ? cause.message : String(cause) });
}

function reportsSaves(saved: Queue.Queue<string>, uses: (server: ViteDevServer) => void): Plugin {
	return {
		configureServer(server) {
			uses(server);
			const generated = join(server.config.root, "src", "generated");
			server.watcher.on("all", (_event, file) => {
				// The generator reports what it rewrote itself, before the watcher does.
				if (!file.startsWith(generated)) {
					Queue.offerUnsafe(saved, file);
				}
			});
		},
		name: "shivaedev:build-hosts",
	};
}

export const viteDevelopment = Effect.fn("Build.viteDevelopment")(function* () {
	const saved = yield* Queue.unbounded<string>();
	// A change to the Vite configuration replaces the watcher, and the plugin is configured again with the new one.
	let current: ViteDevServer | undefined;
	const plugin = reportsSaves(saved, (configured) => {
		current = configured;
	});
	const server = yield* Effect.acquireRelease(Effect.tryPromise({ catch: failure, try: () => createServer({ plugins: [plugin] }) }), (started) =>
		Effect.promise(() => started.close()),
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
