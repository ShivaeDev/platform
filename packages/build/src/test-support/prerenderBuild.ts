import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, FileSystem, Path } from "effect";
import { build } from "vite";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appViteConfig } from "#appViteConfig.ts";
import { emptyProject, writeFiles } from "#test/fixtureProject.ts";
import { MARKETING_PROJECT } from "#test/marketingProject.ts";

interface PrerenderBuildEngine {
	readonly root: string;
}

const CONDITIONS = ["@shivaedev/source", "module", "browser", "development|production"];

export const prerenderBuild = storyKit({
	*create() {
		const engine: PrerenderBuildEngine = { root: yield* emptyProject() };
		return engine;
	},
	inspect: ({ root }) => ({ root }),
	layer: NodeServices.layer,
	name: "prerender build",
	stages: ["project"],
	verbs: (engine, story) => ({
		// Written to disk, because the prerendered pages are assembled from the index.html the build writes.
		builds: (mode: "native" | "production" = "production") => {
			story.tell(`the application runs vite build --mode ${mode} with appViteConfig, which writes dist`);
			const config = {
				...appViteConfig([], CONDITIONS),
				build: { minify: false },
				configFile: false as const,
				logLevel: "silent" as const,
				mode,
				root: engine.root,
			};
			return Effect.tryPromise({
				catch: (cause) => ({ failed: cause instanceof Error ? cause.message : String(cause) }),
				try: () => build(config),
			}).pipe(
				Effect.as("built" as const),
				Effect.catch((failure) => Effect.succeed(failure)),
			);
		},
		prerendered: Effect.fn("PrerenderBuildStory.prerendered")(function* () {
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			const folder = path.join(engine.root, "dist", "prerendered");
			if (!(yield* fs.exists(folder))) {
				return {};
			}
			const files = (yield* fs.readDirectory(folder)).sort();
			return Object.fromEntries(
				yield* Effect.forEach(files, (file) => Effect.map(fs.readFileString(path.join(folder, file)), (text) => [file, text] as const)),
			);
		}),
	}),
});

export function marketingApplication(kind: keyof typeof MARKETING_PROJECT) {
	return prerenderBuild.trait("project", `the application has ${kind}`, (engine) => writeFiles(engine.root, MARKETING_PROJECT[kind]));
}
