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

const HostRecord = Schema.fromJsonString(Schema.Struct({ host: Schema.String, path: Schema.String }));

interface Answer {
	readonly body: string;
	readonly status: number;
}

interface DevelopmentEngine {
	answer: Answer | undefined;
	readonly origin: string;
}

function forwarded(answer: Answer | undefined) {
	if (answer === undefined) {
		throw new Error("Request a path through Vite before reading what the application host received");
	}
	return answer.status === 200 ? Schema.decodeUnknownSync(HostRecord)(answer.body) : `not forwarded: Vite answered HTTP ${answer.status}`;
}

export const development = storyKit({
	*create() {
		const host = createServer((request, response) => {
			response.setHeader("content-type", "application/json");
			response.end(JSON.stringify({ host: request.headers.host, path: request.url }));
		});
		const hostUrl = yield* loopbackServer(host);
		const root = yield* emptyProject();
		yield* writeFiles(root, { "src/client.ts": "export {};\n" });
		const fs = yield* FileSystem.FileSystem;
		const outside = (yield* Path.Path).join(yield* fs.makeTempDirectoryScoped({ prefix: "build-story-outside-" }), "secret.ts");
		const outsideModule: Plugin = {
			load: (id) => (id === outside ? OUTSIDE_SOURCE : undefined),
			name: "outside-module",
			resolveId: (id) => (id === OUTSIDE_MODULE ? outside : undefined),
		};
		vi.stubEnv("PORT", new URL(hostUrl).port);
		const config = (() => {
			try {
				return appViteConfig([outsideModule], [], ["/health"], { webPort: 0 });
			} finally {
				vi.unstubAllEnvs();
			}
		})();
		const vite = yield* Effect.acquireRelease(
			Effect.promise(() => createViteServer({ ...config, configFile: false, root, server: { ...config.server, watch: null } })),
			(server) => Effect.promise(() => server.close()),
		);
		yield* Effect.promise(() => vite.listen());
		const origin = vite.resolvedUrls?.local[0];
		if (origin === undefined) {
			throw new Error("Vite has no listening URL");
		}
		const engine: DevelopmentEngine = { answer: undefined, origin };
		return engine;
	},
	inspect: ({ answer, origin }) => ({ answer, origin }),
	layer: NodeServices.layer,
	name: "Vite development proxy",
	stages: [],
	verbs: (engine, story) => ({
		answered: () =>
			Effect.sync(() => {
				if (engine.answer === undefined) {
					throw new Error("Request a path through Vite before reading its answer");
				}
				return engine.answer;
			}),
		hostReceived: () => Effect.sync(() => forwarded(engine.answer)),
		requests: (path: string) =>
			Effect.promise(async () => {
				story.tell(`the browser requests ${path} from Vite`);
				const response = await fetch(new URL(path, engine.origin));
				engine.answer = { body: await response.text(), status: response.status };
			}),
		viteHost: () => Effect.sync(() => new URL(engine.origin).host),
	}),
});
