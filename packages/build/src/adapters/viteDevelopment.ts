import { join, sep } from "node:path";
import { Effect, Queue } from "effect";
import { createServer, type Plugin, type ViteDevServer } from "vite";
import { settledRounds } from "#adapters/buildPlugin.ts";
import { heldProxy } from "#adapters/heldProxy.ts";
import { sayWhoRuns, whoRuns } from "#adapters/runningDevelopment.ts";
import { BuildFailure } from "#BuildFailure.ts";
import type { SettledRounds } from "#generateRound.ts";

export interface SavedFile {
	readonly file: string;
	readonly isGenerated: boolean;
	readonly isNew: boolean;
}

function failure(cause: unknown) {
	return new BuildFailure({ message: cause instanceof Error ? cause.message : String(cause) });
}

const listen = Effect.fn("Build.listen")(function* (server: ViteDevServer) {
	yield* Effect.tryPromise({ catch: failure, try: () => server.listen() }).pipe(
		Effect.catchIf(
			({ message }) => message.endsWith("is already in use"),
			Effect.fnUntraced(function* ({ message }) {
				const holder = (yield* Effect.promise(() => whoRuns(server.config))) ?? "another program";
				return yield* new BuildFailure({
					message: `${message} by ${holder}. To run this app beside it, set a PORT and a PUBLIC_URL of its own in .env.local.`,
				});
			}),
		),
	);
});

function developmentPlugin(pages: Effect.Effect<void>, saved: Queue.Queue<SavedFile>, uses: (server: ViteDevServer) => void): Plugin {
	return {
		config: heldProxy(pages),
		configureServer(server) {
			uses(server);
			server.middlewares.use(sayWhoRuns(server.config));
			server.middlewares.use((request, _response, next) => {
				if (request.headers.accept?.includes("text/html") === true) {
					Effect.runFork(Effect.andThen(pages, Effect.sync(next)));
				} else {
					next();
				}
			});
			const generated = join(server.config.root, "src", "generated", sep);
			server.watcher.on("all", (event, file) => {
				// The generator reports what it rewrote. The event only wakes the runner, for a round that began after the runner had asked.
				// The output of `pnpm dev > dev.log` is no save. A server that ended would start again with every line it had printed.
				if (!file.endsWith(".log")) {
					Queue.offerUnsafe(saved, { file, isGenerated: file.startsWith(generated), isNew: event === "add" });
				}
			});
		},
		name: "shivaedev:build-hosts",
	};
}

export const viteDevelopment = Effect.fn("Build.viteDevelopment")(function* (pages: Effect.Effect<void>) {
	const saved = yield* Queue.unbounded<SavedFile>();
	let current: ViteDevServer | undefined;
	const plugin = developmentPlugin(pages, saved, (configured) => {
		current = configured;
	});
	const server = yield* Effect.acquireRelease(
		Effect.tryPromise({ catch: failure, try: () => createServer({ plugins: [plugin], server: { warmup: { clientFiles: ["./index.html"] } } }) }),
		(started) => Effect.promise(() => started.close()),
	);
	// A change to the Vite configuration replaces `current` and closes the generator that is asked here, so the next one answers.
	async function settled(): Promise<SettledRounds | undefined> {
		const asked = current;
		return await (asked && settledRounds(asked))?.catch((cause: unknown) => {
			if (current === asked) {
				throw cause;
			}
			return settled();
		});
	}
	yield* listen(server);
	yield* Effect.sync(() => server.printUrls());
	return {
		saved,
		settled: Effect.promise(settled),
		watch: (file: string) => {
			if (!file.startsWith(join(server.config.root, sep))) {
				current?.watcher.add(file);
			}
		},
	};
});
