import { join, sep } from "node:path";
import { Effect, Queue } from "effect";
import { createServer, type Plugin, type ViteDevServer } from "vite";
import { settledRounds } from "#adapters/buildPlugin.ts";
import { BuildFailure } from "#BuildFailure.ts";

export interface SavedFile {
	readonly file: string;
	readonly isNew: boolean;
}

function failure(cause: unknown) {
	return new BuildFailure({ message: cause instanceof Error ? cause.message : String(cause) });
}

function developmentPlugin(pages: Effect.Effect<void>, saved: Queue.Queue<SavedFile>, uses: (server: ViteDevServer) => void): Plugin {
	return {
		configureServer(server) {
			uses(server);
			server.middlewares.use((request, _response, next) => {
				if (request.headers.accept?.includes("text/html") === true) {
					Effect.runFork(Effect.andThen(pages, Effect.sync(next)));
				} else {
					next();
				}
			});
			const generated = join(server.config.root, "src", "generated", sep);
			server.watcher.on("all", (event, file) => {
				// The generator reports what it rewrote itself, before the watcher does.
				if (!file.startsWith(generated)) {
					Queue.offerUnsafe(saved, { file, isNew: event === "add" });
				}
			});
		},
		name: "shivaedev:build-hosts",
	};
}

export const viteDevelopment = Effect.fn("Build.viteDevelopment")(function* (pages: Effect.Effect<void>) {
	const saved = yield* Queue.unbounded<SavedFile>();
	// A change to the Vite configuration replaces the watcher, and the plugin is configured again with the new one.
	let current: ViteDevServer | undefined;
	const plugin = developmentPlugin(pages, saved, (configured) => {
		current = configured;
	});
	const server = yield* Effect.acquireRelease(
		Effect.tryPromise({ catch: failure, try: () => createServer({ plugins: [plugin], server: { warmup: { clientFiles: ["./index.html"] } } }) }),
		(started) => Effect.promise(() => started.close()),
	);
	yield* Effect.tryPromise({ catch: failure, try: () => server.listen() });
	yield* Effect.sync(() => server.printUrls());
	return {
		saved,
		settled: Effect.promise(async () => (current === undefined ? undefined : settledRounds(current))),
		watch: (file: string) => {
			if (!file.startsWith(join(server.config.root, sep))) {
				current?.watcher.add(file);
			}
		},
	};
});
