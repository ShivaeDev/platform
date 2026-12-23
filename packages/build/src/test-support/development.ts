import { createServer } from "node:http";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, FileSystem, Path, Schema } from "effect";
import type { Plugin } from "vite";
import { vi } from "vitest";
import { createViteServer } from "vitest/node";
import { loopbackServer } from "@shivaedev/test-story/server/adapters/loopback.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appViteConfig } from "#appViteConfig.ts";
import { emptyProject, writeFiles } from "#test/fixtureProject.ts";

// A plugin resolves this id to a path in a directory beside the application, outside every path Vite allows, and loads its source itself.
export const OUTSIDE_MODULE = "virtual:outside.ts";
const OUTSIDE_SOURCE = 'export const secret = "outside the application";\n';

// The same plugin resolves this id to a path in the application.
export const INSIDE_MODULE = "virtual:inside.ts";
const INSIDE_SOURCE = 'export const page = "inside the application";\n';

const HostRecord = Schema.fromJsonString(Schema.Struct({ forwarded: Schema.String, host: Schema.String, path: Schema.String }));

const requested = Effect.fn("DevelopmentStory.requested")((origin: string, path: string, headers: Record<string, string> = {}) =>
	Effect.promise(async () => {
		const response = await fetch(new URL(path, origin), { headers });
		return { body: await response.text(), status: response.status };
	}),
);

interface Development {
	address: string;
	readonly hostUrl: string;
	readonly modulePlugin: Plugin;
	origin: string;
	publicUrl: string | undefined;
	readonly root: string;
}

const listens = Effect.fn("DevelopmentStory.listens")(function* (engine: Development) {
	vi.stubEnv("PORT", new URL(engine.hostUrl).port);
	vi.stubEnv("PUBLIC_URL", engine.publicUrl);
	const config = (() => {
		try {
			return appViteConfig([engine.modulePlugin], [], ["/health"], { webPort: 0 });
		} finally {
			vi.unstubAllEnvs();
		}
	})();
	const vite = yield* Effect.acquireRelease(
		Effect.promise(() => createViteServer({ ...config, configFile: false, root: engine.root, server: { ...config.server, watch: null } })),
		(server) => Effect.promise(() => server.close()),
	);
	yield* Effect.promise(() => vite.listen());
	const origin = vite.resolvedUrls?.local[0];
	if (origin === undefined) {
		throw new Error("Vite has no listening URL");
	}
	const listening = vite.httpServer?.address();
	engine.address = typeof listening === "object" ? (listening?.address ?? "") : "";
	engine.origin = origin;
});

export const development = storyKit({
	after: { configured: listens },
	*create() {
		const host = createServer((request, response) => {
			response.setHeader("content-type", "application/json");
			const { host: named, "x-forwarded-host": forwarded, "x-forwarded-proto": protocol } = request.headers;
			response.end(JSON.stringify({ forwarded: `${protocol}://${forwarded}`, host: named, path: request.url }));
		});
		const hostUrl = yield* loopbackServer(host);
		const root = yield* emptyProject();
		yield* writeFiles(root, { "src/client.ts": "export {};\n" });
		const fs = yield* FileSystem.FileSystem;
		const path = yield* Path.Path;
		const inside = path.join(root, "src/inside.ts");
		const outside = path.join(yield* fs.makeTempDirectoryScoped({ prefix: "build-story-outside-" }), "secret.ts");
		const sources = new Map([
			[inside, INSIDE_SOURCE],
			[outside, OUTSIDE_SOURCE],
		]);
		const resolved = new Map([
			[INSIDE_MODULE, inside],
			[OUTSIDE_MODULE, outside],
		]);
		const modulePlugin: Plugin = {
			load: (id) => sources.get(id),
			name: "fixture-modules",
			resolveId: (id) => resolved.get(id),
		};
		const engine: Development = { address: "", hostUrl, modulePlugin, origin: "", publicUrl: undefined, root };
		return engine;
	},
	inspect: ({ origin }) => ({ origin }),
	layer: NodeServices.layer,
	name: "Vite development proxy",
	stages: ["configured"],
	verbs: (engine, story) => ({
		answers: (path: string) => {
			story.tell(`the browser requests ${path} from Vite`);
			return requested(engine.origin, path);
		},
		hostReceives: Effect.fn("DevelopmentStory.hostReceives")(function* (path: string, headers?: Record<string, string>) {
			story.tell(`the browser requests ${path} from Vite${headers === undefined ? "" : ` with ${JSON.stringify(headers)}`}`);
			const { body, status } = yield* requested(engine.origin, path, headers);
			return status === 200 ? yield* Schema.decodeEffect(HostRecord)(body) : `not forwarded: Vite answered HTTP ${status}`;
		}),
		viteAddress: () => Effect.succeed(engine.address),
		viteHost: () => Effect.succeed(new URL(engine.origin).host),
	}),
});

export function publicUrl(url: string) {
	return development.trait("configured", `development starts with PUBLIC_URL=${url}`, (engine) => {
		engine.publicUrl = url;
	});
}
