import tailwindcss from "@tailwindcss/vite";
import { Effect, type PlatformError, Queue } from "effect";
import { build, createServer, defaultClientConditions, type InlineConfig, type Logger, type ViteDevServer } from "vite";
import { vi } from "vitest";
import { buildPlugin } from "#adapters/buildPlugin.ts";
import { appViteConfig } from "#appViteConfig.ts";
import { compilerTimings, TIMINGS_FOLDER } from "#test/compilerTimings.ts";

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

function attempt<A>(start: () => Promise<A>) {
	return Effect.tryPromise({ catch: (cause) => ({ failed: cause instanceof Error ? cause.message : String(cause) }), try: start });
}

export const viteBuild = Effect.fn("BuildStory.viteBuild")(function* (root: string, mode: "native" | "production") {
	return yield* attempt(() =>
		build({
			...appViteConfig([tailwindcss()], ["@shivaedev/source"]),
			build: { minify: false },
			configFile: false,
			logLevel: "silent",
			mode,
			root,
		}),
	).pipe(
		Effect.as("built" as const),
		Effect.catch((failure) => Effect.succeed(failure)),
	);
});

function developmentConfig(root: string, terminal: string[]): InlineConfig {
	return {
		clearScreen: false,
		configFile: false,
		customLogger: terminalOf(terminal),
		logLevel: "warn",
		// Dependency discovery reloads the page once it has optimized what the first request found, which no story is about.
		optimizeDeps: { include: [], noDiscovery: true },
		plugins: [buildPlugin()],
		resolve: { conditions: ["@shivaedev/source", ...defaultClientConditions] },
		root,
		// The fixture's packages are links into this repository, outside the folders Vite may serve.
		server: { fs: { strict: false }, host: "127.0.0.1", port: 0 },
	};
}

function messageOf(data: unknown): BrowserMessage | undefined {
	const payload: { type?: string; err?: { message?: string }; triggeredBy?: string } = JSON.parse(String(data));
	if (payload.type === "full-reload") {
		return { reloadAfter: payload.triggeredBy ?? "" };
	}
	return payload.type === "error" ? { overlay: payload.err?.message ?? "" } : undefined;
}

export interface DevServer {
	readonly browser: Queue.Queue<BrowserMessage>;
	readonly compilersEnded: Effect.Effect<number, PlatformError.PlatformError>;
	readonly server: ViteDevServer;
	readonly terminal: readonly string[];
	readonly url: string;
	readonly written: Queue.Queue<string>;
}

export const viteDevServer = Effect.fn("BuildStory.viteDevServer")(function* (root: string) {
	const terminal: string[] = [];
	const { compilersEnded, folder } = yield* compilerTimings();
	yield* Effect.acquireRelease(
		Effect.sync(() => vi.stubEnv(TIMINGS_FOLDER, folder)),
		() => Effect.sync(() => vi.unstubAllEnvs()),
	);
	const server = yield* Effect.acquireRelease(
		attempt(() => createServer(developmentConfig(root, terminal))),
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
	const devServer: DevServer = { browser, compilersEnded, server, terminal, url, written };
	return devServer;
});
