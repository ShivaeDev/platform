import * as NodeServices from "@effect/platform-node/NodeServices";
import { ConfigProvider, Effect, FileSystem, Layer, Option, Path, Queue, Schema } from "effect";
import { vi } from "vitest";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Compiler } from "#compiler/service.ts";
import { writeAtomically } from "#files.ts";
import { generate } from "#generate.ts";
import { writePrerendered } from "#prerenderedSite.ts";
import { NOTES_PAGE, NOTES_TEST } from "#test/authorFiles.ts";
import { BROWSER_PAGE, DEPENDENCY_ENTRIES } from "#test/browserPages.ts";
import { emptyProject, vitestRun, writeFiles } from "#test/fixtureProject.ts";
import { NOTES_PROJECT } from "#test/notesProject.ts";
import { MARKETING_PAGES, PRICING_PAGES } from "#test/pages.ts";
import { serverCodeFiles } from "#test/serverCodeFiles.ts";
import { type DevServer, viteBuild, viteDevServer } from "#test/viteRuns.ts";

const LISTS = { client: "src/generated/client/modules.ts", server: "src/generated/server/modules.ts" } as const;
const PathList = Schema.fromJsonString(Schema.Struct({ paths: Schema.Array(Schema.String) }));

interface ProjectEngine {
	devServer: Option.Option<DevServer>;
	lastEdited: string;
	readonly lists: Map<string, string>;
	readonly root: string;
	viteRoot: string;
}

const runningDevServer = Effect.fn("BuildStory.runningDevServer")(function* (engine: ProjectEngine) {
	return Option.isSome(engine.devServer) ? engine.devServer.value : yield* Effect.die(new Error("no dev server is running"));
});

const textOf = Effect.fn("BuildStory.textOf")(function* (engine: ProjectEngine, file: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const full = path.join(engine.root, file);
	return (yield* fs.exists(full)) ? yield* fs.readFileString(full) : "missing";
});

const saves = Effect.fn("BuildStory.saves")(function* (engine: ProjectEngine, file: string, text: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const full = path.join(engine.root, file);
	engine.lastEdited = full;
	yield* fs.makeDirectory(path.dirname(full), { recursive: true });
	yield* writeAtomically(full, text);
});

const replaced = Effect.fn("BuildStory.replaced")(function* (engine: ProjectEngine, file: string, from: string, to: string) {
	const text = yield* textOf(engine, file);
	if (!text.includes(from)) {
		return yield* Effect.die(new Error(`${file} does not contain ${from}`));
	}
	yield* saves(engine, file, text.replace(from, to));
});

export const project = storyKit({
	*create() {
		const root = yield* emptyProject();
		const engine: ProjectEngine = { devServer: Option.none(), lastEdited: "", lists: new Map(), root, viteRoot: root };
		return engine;
	},
	inspect: ({ root }) => ({ root }),
	layer: Layer.merge(NodeServices.layer, Compiler.layer),
	name: "project",
	stages: ["project", "page"],
	verbs: (engine, story) => ({
		browserLoadsThePage: Effect.fn("BuildStory.browserLoadsThePage")(function* () {
			story.tell("the browser loads the page's script and the generated client it imports");
			const { url } = yield* runningDevServer(engine);
			const answers = yield* Effect.forEach(["/main.ts", `/@fs${engine.root}/src/generated/modules/notes/notes.ts`], (file) =>
				Effect.promise(() => fetch(`${url}${file}`).then((response) => response.text().then(() => response.ok))),
			);
			return answers.every(Boolean) ? "loaded" : "failed";
		}),
		// A reload for an earlier write, such as one of the fixture's own that macOS reports late, answers no question of the story.
		browserReceives: Effect.fn("BuildStory.browserReceives")(function* () {
			const { browser } = yield* runningDevServer(engine);
			const path = yield* Path.Path;
			while (true) {
				const message = yield* Queue.take(browser);
				if ("overlay" in message) {
					return message;
				}
				if (message.reloadAfter === engine.lastEdited) {
					return { reloadAfter: path.relative(engine.root, message.reloadAfter) };
				}
			}
		}),
		builds: (mode: "native" | "production" = "production") => {
			story.tell(`the application runs vite build --mode ${mode} with appViteConfig`);
			return viteBuild(engine.viteRoot, mode);
		},
		bundledDependencyEntries: Effect.fn("BuildStory.bundledDependencyEntries")(function* () {
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			const assets = path.join(engine.root, "dist", "assets");
			const bundle = yield* Effect.forEach(yield* fs.readDirectory(assets), (file) => fs.readFileString(path.join(assets, file)));
			return DEPENDENCY_ENTRIES.filter((name) => bundle.some((text) => text.includes(name)));
		}),
		// The build's last step on its own, after vite has written dist/index.html, because this process is no deployment.
		deploymentWritesPage: Effect.fn("BuildStory.deploymentWritesPage")(function* (image?: string) {
			const head = image === undefined ? "" : `<meta content="${image}" property="og:image"/>`;
			story.tell(
				`a deployment without PUBLIC_URL writes an about page with ${image === undefined ? "no preview image" : `the preview image ${image}`}`,
			);
			const path = yield* Path.Path;
			yield* writeFiles(engine.root, { "dist/index.html": MARKETING_PAGES["index.html"] ?? "" });
			const environment = ConfigProvider.fromUnknown({ "NODE_ENV": "production" });
			return yield* writePrerendered(path.join(engine.root, "dist"), [{ body: "<h1>About Tally</h1>", head, path: "/about" }]).pipe(
				Effect.provideService(ConfigProvider.ConfigProvider, environment),
				Effect.provideService(ProcessConfigProvider, environment),
				Effect.as("written"),
				Effect.catchTag("BuildFailure", (failure) => Effect.succeed(`refused: ${failure.message}`)),
			);
		}),
		edits: (file: string, from: string, to: string) => {
			story.tell(`the author changes ${from} to ${to} in ${file}`);
			return replaced(engine, file, from, to);
		},
		generatedFile: (file: string) => textOf(engine, file),
		listRewritten: Effect.fn("BuildStory.listRewritten")(function* (side: keyof typeof LISTS) {
			const { written } = yield* runningDevServer(engine);
			const path = yield* Path.Path;
			while (true) {
				if ((yield* Queue.take(written)) !== path.join(engine.root, LISTS[side])) {
					continue;
				}
				const text = yield* textOf(engine, LISTS[side]);
				if (text !== engine.lists.get(side)) {
					engine.lists.set(side, text);
					return text;
				}
			}
		}),
		moduleGraphEntry: Effect.fn("BuildStory.moduleGraphEntry")(function* (file: string) {
			const { server } = yield* runningDevServer(engine);
			const path = yield* Path.Path;
			const module = server.environments.client.moduleGraph.getModuleById(path.join(engine.root, file));
			if (module === undefined) {
				return "not loaded";
			}
			return module.transformResult === null ? "invalidated" : "transformed";
		}),
		prerendered: Effect.fn("BuildStory.prerendered")(function* () {
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			const folder = path.join(engine.root, "dist", "prerendered");
			const files = (yield* fs.exists(folder)) ? (yield* fs.readDirectory(folder)).toSorted() : [];
			const texts = yield* Effect.forEach(files, (file) => Effect.map(fs.readFileString(path.join(folder, file)), (text) => [file, text] as const));
			return Object.fromEntries(texts);
		}),
		prerenderedPaths: Effect.fn("BuildStory.prerenderedPaths")(function* () {
			const text = yield* textOf(engine, "dist/prerendered.json");
			return text === "missing" ? "no list" : yield* Schema.decodeEffect(PathList)(text);
		}),
		removes: Effect.fn("BuildStory.removes")(function* (file: string) {
			story.tell(`the author removes ${file}`);
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			yield* fs.remove(path.join(engine.root, file));
		}),
		runsVitestAtOnce: (...configs: readonly string[]) => {
			story.tell(`vitest runs start at once with ${configs.join(" and ")}`);
			return Effect.forEach(configs, (config) => vitestRun(engine.root, config), { concurrency: "unbounded" });
		},
		startsTheDevServer: Effect.fn("BuildStory.startsTheDevServer")(function* () {
			story.tell("the author starts the vite dev server and the browser connects to it");
			const started = yield* viteDevServer(engine.viteRoot).pipe(
				Effect.map((devServer) => {
					engine.devServer = Option.some(devServer);
					return "started" as const;
				}),
				Effect.catch((failure) => Effect.succeed(failure)),
			);
			for (const side of ["client", "server"] as const) {
				engine.lists.set(side, yield* textOf(engine, LISTS[side]));
			}
			return started;
		}),
		stopsTheDevServer: Effect.fn("BuildStory.stopsTheDevServer")(function* () {
			story.tell("the dev server stops");
			const { compilersEnded, server } = yield* runningDevServer(engine);
			yield* Effect.promise(() => server.close());
			return { compilersEnded: yield* compilersEnded };
		}),
		terminalErrors: () => Effect.map(runningDevServer(engine), ({ terminal }) => terminal),
		upToDate: () =>
			generate(engine.root, { check: true }).pipe(
				Effect.as("every generated file is up to date"),
				Effect.catchTag("GenerateFailed", (failed) => Effect.succeed(failed.problems.join("\n"))),
			),
		writes: Effect.fn("BuildStory.writes")(function* (files: Readonly<Record<string, string>>) {
			for (const [file, text] of Object.entries(files)) {
				story.tell(`the author writes ${file}`);
				yield* saves(engine, file, text);
			}
		}),
	}),
});

const rootedAtTheClientFolder = Effect.fn("BuildStory.rootedAtTheClientFolder")(function* (
	engine: ProjectEngine,
	page: Readonly<Record<string, string>>,
) {
	const path = yield* Path.Path;
	yield* writeFiles(engine.root, page);
	engine.viteRoot = path.join(engine.root, "src", "client");
});

const linkedPackage = Effect.fn("BuildStory.linkedPackage")(function* (engine: ProjectEngine, name: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	yield* fs.makeDirectory(path.join(engine.root, "node_modules", "@fixture"));
	yield* fs.symlink(path.join(engine.root, "packages", name), path.join(engine.root, "node_modules", "@fixture", name));
});

export function notesApplication() {
	return project.trait("project", "the application has the notes module, and nothing has generated its client yet", (engine) =>
		writeFiles(engine.root, NOTES_PROJECT),
	);
}

export function browserPage() {
	return project.trait(
		"page",
		"the page uses the generated notes client, deployUpdate, a stream-only contract, a workspace package and a dependency with browser and module entries",
		function* (engine) {
			yield* writeFiles(engine.root, BROWSER_PAGE);
			yield* linkedPackage(engine, "billing");
		},
	);
}

export function serverCodePage() {
	return project.trait("page", "the page in src/client, Vite's root, reaches every kind of server code", function* (engine) {
		yield* rootedAtTheClientFolder(engine, serverCodeFiles());
		yield* linkedPackage(engine, "accounts");
	});
}

export function notesPage() {
	return project.trait("page", "the page in src/client, Vite's root, uses the generated notes client", (engine) =>
		rootedAtTheClientFolder(engine, NOTES_PAGE),
	);
}

export function notesTest() {
	return project.trait(
		"page",
		"src/client has a test that imports the generated notes wire, a DOM test and a slow test, and one of two vitest configs is rooted there",
		(engine) => writeFiles(engine.root, NOTES_TEST),
	);
}

export const RETURNS_NOTES = "return listed(yield* store.rows);";
export const RETURNS_A_MAP = "return new Map(listed(yield* store.rows).map((note) => [note.id, note]));";

export function listReturnsMap() {
	return project.trait("page", "the notes module's list returns a Map, which the wire cannot carry", (engine) =>
		replaced(engine, "src/modules/notes/list.ts", RETURNS_NOTES, RETURNS_A_MAP),
	);
}

export function solutionTsconfig() {
	return project.trait("page", "the project's tsconfig.json holds no files, only a reference to tsconfig.app.json", function* (engine) {
		yield* writeFiles(engine.root, {
			"tsconfig.app.json": yield* textOf(engine, "tsconfig.json"),
			"tsconfig.json": `${JSON.stringify({ files: [], references: [{ path: "./tsconfig.app.json" }] }, undefined, "\t")}\n`,
		});
	});
}

export function marketingPages(publicUrl: string) {
	return project.trait(
		"project",
		`the application has two marketing pages with a preview image, and its PUBLIC_URL is ${publicUrl}`,
		function* (engine) {
			yield* Effect.acquireRelease(
				Effect.sync(() => vi.stubEnv("PUBLIC_URL", publicUrl)),
				() => Effect.sync(() => vi.unstubAllEnvs()),
			);
			yield* writeFiles(engine.root, MARKETING_PAGES);
		},
	);
}

export function pricingPageWithLoader() {
	return project.trait("project", "the application has a marketing page at /pricing with a loader", (engine) =>
		writeFiles(engine.root, { ...MARKETING_PAGES, ...PRICING_PAGES }),
	);
}
