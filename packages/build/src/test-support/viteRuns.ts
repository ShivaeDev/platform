import { Effect, FileSystem, Queue } from "effect";
import { build, createServer, defaultClientConditions, type InlineConfig, type Logger, type ViteDevServer } from "vite";
import { vi } from "vitest";
import { buildPlugin } from "#adapters/vitePlugin.ts";
import { type AppViteOptions, appViteConfig } from "#appViteConfig.ts";

// What reaches the browser over Vite's HMR socket: a page reload and the file whose change caused it, or the error overlay.
export type BrowserMessage = { readonly overlay: string } | { readonly reloadAfter: string };

function ignore() {
	return undefined;
}

function terminalOf(lines: string[]): Logger {
	return {
		clearScreen: ignore,
		error: (message) => {
			lines.push(message);
		},
		hasErrorLogged: () => false,
		hasWarned: false,
		info: ignore,
		warn: ignore,
		warnOnce: ignore,
	};
}

function configFor(root: string, terminal: string[]): InlineConfig {
	return {
		build: { minify: false, write: false },
		clearScreen: false,
		configFile: false,
		customLogger: terminalOf(terminal),
		logLevel: "warn",
		// Dependency discovery reloads the page once it has optimized what the first request found, which no story is about.
		optimizeDeps: { include: [], noDiscovery: true },
		plugins: [buildPlugin()],
		resolve: { conditions: ["@shivaedev/source", ...defaultClientConditions] },
		root,
		server: { fs: { strict: false }, host: "127.0.0.1", port: 0 },
	};
}

function attempt<A>(start: () => Promise<A>) {
	return Effect.tryPromise({ catch: (cause) => ({ failed: cause instanceof Error ? cause.message : String(cause) }), try: start });
}

export const viteBuild = Effect.fn("BuildStory.viteBuild")(function* (root: string) {
	const terminal: string[] = [];
	return yield* attempt(() => build(configFor(root, terminal))).pipe(
		Effect.as("built" as const),
		Effect.catch((failure) => Effect.succeed(failure)),
	);
});

function appConfigFor(root: string, options: AppViteOptions) {
	return {
		...appViteConfig([], ["@shivaedev/source"], [], options),
		build: { minify: false, write: false },
		configFile: false as const,
		logLevel: "silent" as const,
		root,
	};
}

export const appConfigBuild = Effect.fn("BuildStory.appConfigBuild")(function* (root: string, options: AppViteOptions) {
	return yield* attempt(() => build(appConfigFor(root, options))).pipe(
		Effect.as("built" as const),
		Effect.catch((failure) => Effect.succeed(failure)),
	);
});

export const appConfigBundle = Effect.fn("BuildStory.appConfigBundle")(function* (root: string) {
	const built = yield* attempt(() => build(appConfigFor(root, {})));
	if (!(Array.isArray(built) || "output" in built)) {
		return yield* Effect.die(new Error("vite build started a watcher instead of building once"));
	}
	const outputs = Array.isArray(built) ? built : [built];
	return outputs.flatMap(({ output }) => output.flatMap((file) => (file.type === "chunk" ? [file.code] : []))).join("\n");
});

function messageOf(data: unknown): BrowserMessage | undefined {
	const payload: { type?: string; err?: { message?: string }; triggeredBy?: string } = JSON.parse(String(data));
	if (payload.type === "full-reload") {
		return { reloadAfter: payload.triggeredBy ?? "" };
	}
	return payload.type === "error" ? { overlay: payload.err?.message ?? "" } : undefined;
}

export interface DevServer {
	readonly browser: Queue.Queue<BrowserMessage>;
	// TypeScript writes a file here for each compiler process the server started, when that process is closed.
	readonly compilerTimings: string;
	readonly server: ViteDevServer;
	readonly terminal: readonly string[];
	readonly url: string;
	readonly written: Queue.Queue<string>;
}

export const viteDevServer = Effect.fn("BuildStory.viteDevServer")(function* (root: string) {
	const terminal: string[] = [];
	const fs = yield* FileSystem.FileSystem;
	const compilerTimings = yield* fs.makeTempDirectoryScoped({ prefix: "compiler-timings-" });
	yield* Effect.acquireRelease(
		Effect.sync(() => vi.stubEnv("TS_API_TIMING_DIR", compilerTimings)),
		() => Effect.sync(() => vi.unstubAllEnvs()),
	);
	const server = yield* Effect.acquireRelease(
		attempt(() => createServer(configFor(root, terminal))),
		(started) => Effect.promise(() => started.close()),
	);
	yield* attempt(() => server.listen());
	const address = server.httpServer?.address();
	const port = typeof address === "object" && address !== null ? address.port : 0;
	const url = `http://127.0.0.1:${port}`;
	const browser = yield* Queue.unbounded<BrowserMessage>();
	yield* Effect.acquireRelease(
		Effect.callback<WebSocket>((resume) => {
			const socket = new WebSocket(`ws://127.0.0.1:${port}/?token=${server.config.webSocketToken}`, "vite-hmr");
			socket.addEventListener("message", ({ data }) => {
				if (String(data).includes('"connected"')) {
					resume(Effect.succeed(socket));
					return;
				}
				const message = messageOf(data);
				if (message !== undefined) {
					Queue.offerUnsafe(browser, message);
				}
			});
		}),
		(socket) => Effect.sync(() => socket.close()),
	);
	const written = yield* Queue.unbounded<string>();
	server.watcher.on("all", (event, file) => {
		if (event === "add" || event === "change") {
			Queue.offerUnsafe(written, file);
		}
	});
	const devServer: DevServer = { browser, compilerTimings, server, terminal, url, written };
	return devServer;
});
