import { Effect } from "effect";
import { resolveConfig } from "vite";
import { vi } from "vitest";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appViteConfig } from "#appViteConfig.ts";

interface Engine {
	conditions: string[];
	config: ReturnType<typeof appViteConfig> | undefined;
	env: { "PORT"?: string; "VITE_PORT"?: string };
}

export const viteConfig = storyKit({
	create: () => Effect.sync((): Engine => ({ conditions: [], config: undefined, env: {} })),
	name: "application Vite configuration",
	stages: ["environment", "conditions"],
	verbs: (engine, story) => ({
		// Vite's resolved client environment, because Vite replaces its default conditions with whatever list the config names.
		browserConditions: () =>
			Effect.promise(() => resolveConfig({ ...builtConfig(engine), configFile: false, logLevel: "silent" }, "build")).pipe(
				Effect.map((resolved) => resolved.environments.client?.resolve.conditions),
			),
		build: (ports: { webPort?: number } = {}) =>
			Effect.sync(() => {
				story.tell("the app builds its shared Vite configuration");
				vi.stubEnv("PORT", engine.env.PORT);
				vi.stubEnv("VITE_PORT", engine.env.VITE_PORT);
				try {
					engine.config = appViteConfig([], engine.conditions, ["/health"], ports);
				} finally {
					vi.unstubAllEnvs();
				}
			}),
		ports: () =>
			Effect.sync(() => {
				const config = builtConfig(engine);
				return {
					proxyTargets: Object.fromEntries(Object.entries(config.server.proxy).map(([path, proxy]) => [path, proxy.target])),
					serverPort: config.server.port,
				};
			}),
	}),
});

function builtConfig(engine: Engine) {
	if (engine.config === undefined) {
		throw new Error("Build the Vite configuration before reading it");
	}
	return engine.config;
}

export function environmentPorts(env: Engine["env"]) {
	return viteConfig.trait("environment", `the app's environment supplies ${JSON.stringify(env)}`, (engine) => {
		engine.env = env;
	});
}

export function exportConditions(conditions: string[]) {
	return viteConfig.trait("conditions", `the app names the export conditions ${JSON.stringify(conditions)}`, (engine) => {
		engine.conditions = conditions;
	});
}
