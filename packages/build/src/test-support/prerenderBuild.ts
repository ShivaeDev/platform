import * as NodeServices from "@effect/platform-node/NodeServices";
import { ConfigProvider, Effect, FileSystem, Path, Schema } from "effect";
import { build } from "vite";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appViteConfig } from "#appViteConfig.ts";
import { writePrerendered } from "#prerenderedSite.ts";
import { emptyProject, writeFiles } from "#test/fixtureProject.ts";
import { MARKETING_PROJECT } from "#test/marketingProject.ts";

const PathList = Schema.fromJsonString(Schema.Struct({ paths: Schema.Array(Schema.String) }));

const ABOUT_WITH_IMAGE = {
	body: "<h1>About Tally</h1>",
	head: '<title>About Tally</title><meta content="/social.png" property="og:image"/>',
	path: "/about",
};

interface PrerenderBuildEngine {
	readonly environment: Record<string, string>;
	readonly root: string;
}

const CONDITIONS = ["@shivaedev/source", "module", "browser", "development|production"];

export const prerenderBuild = storyKit({
	*create() {
		const engine: PrerenderBuildEngine = { environment: { "NODE_ENV": "test" }, root: yield* emptyProject() };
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
		listedPaths: Effect.fn("PrerenderBuildStory.listedPaths")(function* () {
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			const file = path.join(engine.root, "dist", "prerendered.json");
			return (yield* fs.exists(file)) ? yield* Schema.decodeEffect(PathList)(yield* fs.readFileString(file)) : "no list";
		}),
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
		// The build's last step on its own, after vite has written dist/index.html, so a story chooses the environment it reads.
		writesAboutPageWithImage: Effect.fn("PrerenderBuildStory.writesAboutPageWithImage")(function* () {
			story.tell("the build writes an about page that names /social.png as its preview image");
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			const dist = path.join(engine.root, "dist");
			yield* fs.makeDirectory(dist, { recursive: true });
			yield* fs.writeFileString(path.join(dist, "index.html"), MARKETING_PROJECT["marketing pages"]["index.html"]);
			const environment = ConfigProvider.fromEnv({ env: engine.environment });
			return yield* writePrerendered(dist, [ABOUT_WITH_IMAGE]).pipe(
				Effect.provideService(ConfigProvider.ConfigProvider, environment),
				Effect.provideService(ProcessConfigProvider, environment),
				Effect.as("written"),
				Effect.catchTag("BuildFailure", (failure) => Effect.succeed(`refused: ${failure.message}`)),
			);
		}),
	}),
});

export function marketingApplication(kind: keyof typeof MARKETING_PROJECT) {
	return prerenderBuild.trait("project", `the application has ${kind}`, (engine) => writeFiles(engine.root, MARKETING_PROJECT[kind]));
}

export function deploymentBuild(publicUrl: string | undefined) {
	return prerenderBuild.trait(
		"project",
		`the build runs for a deployment ${publicUrl === undefined ? "without PUBLIC_URL" : `with PUBLIC_URL ${publicUrl}`}`,
		(engine) =>
			Effect.sync(() => {
				engine.environment.NODE_ENV = "production";
				if (publicUrl !== undefined) {
					engine.environment.PUBLIC_URL = publicUrl;
				}
			}),
	);
}
