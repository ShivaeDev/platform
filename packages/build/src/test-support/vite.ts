import * as NodeServices from "@effect/platform-node/NodeServices";
import { ConfigProvider, Effect, FileSystem, Option, Path, Queue } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { AppViteOptions } from "#appViteConfig.ts";
import { readIfPresent, writeAtomically } from "#files.ts";
import { generate } from "#generate.ts";
import { CONDITIONAL_ENTRIES, ENTRY_NAMES } from "#test/conditionalEntries.ts";
import { emptyProject, generatedOncePerFile, vitestRun, writeFiles } from "#test/fixtureProject.ts";
import { MISPLACED_MODULES } from "#test/misplacedModules.ts";
import { NOTES_PROJECT } from "#test/notesProject.ts";
import { operationImportPages } from "#test/operationImportPages.ts";
import { refusedFiles } from "#test/refusedFiles.ts";
import { VITE_PROJECT } from "#test/viteProject.ts";
import { appConfigBuild, appConfigBundle, type DevServer, viteBuild, viteDevServer } from "#test/viteRuns.ts";

const LISTS = { client: "src/generated/client/modules.ts", server: "src/generated/server/modules.ts" } as const;

interface ViteEngine {
	devServer: Option.Option<DevServer>;
	readonly edited: Set<string>;
	listBefore: string;
	readonly lock: string;
	readonly root: string;
	viteRoot: string;
}

// Only the story's lock file, so the lock is taken even on CI, where a set CI variable skips it.
function onlyTheStoryLock(engine: ViteEngine) {
	return Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromEnv({ env: { "HEAVY_PROCESS_LOCK": engine.lock } }));
}

const runningDevServer = Effect.fn("BuildStory.runningDevServer")(function* (engine: ViteEngine) {
	return Option.isSome(engine.devServer) ? engine.devServer.value : yield* Effect.die(new Error("no dev server is running"));
});

export const vite = storyKit({
	*create() {
		const root = yield* emptyProject();
		const path = yield* Path.Path;
		const engine: ViteEngine = {
			devServer: Option.none(),
			edited: new Set(),
			listBefore: "",
			lock: path.join(root, "heavy-process.lock"),
			root,
			viteRoot: root,
		};
		return engine;
	},
	inspect: ({ root }) => ({ root }),
	layer: NodeServices.layer,
	name: "vite",
	stages: ["project", "generated", "page"],
	verbs: (engine, story) => ({
		browserLoadsThePage: Effect.fn("BuildStory.browserLoadsThePage")(function* () {
			story.tell("the browser loads the page's script and the generated client it imports");
			const { url } = yield* runningDevServer(engine);
			const answers = yield* Effect.forEach(["/src/client.ts", "/src/generated/modules/notes/notes.ts"], (file) =>
				Effect.promise(() => fetch(`${url}${file}`).then((response) => response.text().then(() => response.ok))),
			);
			return answers.every(Boolean) ? "loaded" : "failed";
		}),
		// macOS reports the fixture's own writes from just before the watcher started, and Vite reloads the page for them; those
		// reloads answer no edit of the story, so the browser's next answer to an edit is the first reload one caused.
		browserReceives: Effect.fn("BuildStory.browserReceives")(function* () {
			const { browser } = yield* runningDevServer(engine);
			const path = yield* Path.Path;
			while (true) {
				const message = yield* Queue.take(browser);
				if ("overlay" in message) {
					return message;
				}
				if (engine.edited.has(message.reloadAfter)) {
					return { reloadAfter: path.relative(engine.root, message.reloadAfter) };
				}
			}
		}),
		builds: () => {
			story.tell("the application runs vite build");
			return viteBuild(engine.viteRoot);
		},
		buildsWithTheAppConfig: (options: AppViteOptions = {}) => {
			story.tell(`the application runs vite build with appViteConfig and ${JSON.stringify(options)}`);
			return appConfigBuild(engine.root, options);
		},
		bundledEntries: Effect.fn("BuildStory.bundledEntries")(function* () {
			story.tell("the application runs vite build with appViteConfig");
			const bundle = yield* appConfigBundle(engine.root);
			return ENTRY_NAMES.filter((name) => bundle.includes(name));
		}),
		createsTheTagsModule: Effect.fn("BuildStory.createsTheTagsModule")(function* () {
			const { path: file, text } = VITE_PROJECT.tagsModule;
			story.tell(`the developer creates ${file}, which defines the tags module`);
			const path = yield* Path.Path;
			engine.edited.add(path.join(engine.root, file));
			yield* writeAtomically(path.join(engine.root, file), text);
		}),
		edits: Effect.fn("BuildStory.edits")(function* (file: string, from: string, to: string) {
			story.tell(`the developer changes ${from} to ${to} in ${file}`);
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			const text = yield* fs.readFileString(path.join(engine.root, file));
			if (!text.includes(from)) {
				return yield* Effect.die(new Error(`${file} does not contain ${from}`));
			}
			engine.edited.add(path.join(engine.root, file));
			yield* writeAtomically(path.join(engine.root, file), text.replace(from, to));
		}),
		generatedFile: Effect.fn("BuildStory.generatedFile")(function* (file: string) {
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			const full = path.join(engine.root, file);
			return (yield* fs.exists(full)) ? yield* fs.readFileString(full) : "missing";
		}),
		listRewritten: Effect.fn("BuildStory.listRewritten")(function* (side: keyof typeof LISTS) {
			const { written } = yield* runningDevServer(engine);
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			const list = path.join(engine.root, LISTS[side]);
			while (true) {
				if (!((yield* Queue.take(written)) === list)) {
					continue;
				}
				const text = yield* fs.readFileString(list);
				if (text !== engine.listBefore) {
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
		runsVitest: () => {
			story.tell("the application runs vitest");
			return vitestRun(engine.root, engine.lock);
		},
		runsVitestTwiceAtOnce: () => {
			story.tell("two vitest runs start on the project at once");
			return Effect.all([vitestRun(engine.root, engine.lock), vitestRun(engine.root, engine.lock)], { concurrency: 2 });
		},
		startsTheDevServer: Effect.fn("BuildStory.startsTheDevServer")(function* () {
			story.tell("the developer starts the vite dev server and the browser connects to it");
			return yield* viteDevServer(engine.viteRoot).pipe(
				Effect.map((devServer) => {
					engine.devServer = Option.some(devServer);
					return "started" as const;
				}),
				Effect.catch((failure) => Effect.succeed(failure)),
			);
		}),
		terminalErrors: Effect.fn("BuildStory.terminalErrors")(function* () {
			return (yield* runningDevServer(engine)).terminal;
		}),
		upToDate: () =>
			generate(engine.root, { check: true }).pipe(
				Effect.as("every generated file is up to date"),
				Effect.catchTag("GenerateFailed", (failed) => Effect.succeed(failed.problems.join("\n"))),
				onlyTheStoryLock(engine),
			),
		writesTheNotesClientModule: Effect.fn("BuildStory.writesTheNotesClientModule")(function* () {
			const { path: file, text } = VITE_PROJECT.notesClientModule;
			story.tell(`the developer creates ${file}, exporting the notes client module`);
			const path = yield* Path.Path;
			engine.listBefore = Option.getOrElse(yield* readIfPresent(path.join(engine.root, LISTS.client)), () => "");
			engine.edited.add(path.join(engine.root, file));
			yield* writeAtomically(path.join(engine.root, file), text);
		}),
		writesTheNotesRegistration: Effect.fn("BuildStory.writesTheNotesRegistration")(function* (annotation: "satisfies AppModule" | ": AppModule") {
			const { path: file, texts } = VITE_PROJECT.notesRegistration;
			story.tell(`the developer creates ${file}, exporting the notes registration written ${annotation}`);
			const path = yield* Path.Path;
			engine.listBefore = Option.getOrElse(yield* readIfPresent(path.join(engine.root, LISTS.server)), () => "");
			engine.edited.add(path.join(engine.root, file));
			yield* writeAtomically(path.join(engine.root, file), texts[annotation]);
		}),
	}),
});

export function notesApplication() {
	return vite.trait("project", "the project has the notes module and a page whose script imports its generated client", (engine) =>
		writeFiles(engine.root, { ...NOTES_PROJECT, ...VITE_PROJECT.notesPage }),
	);
}

export function generatedOnce() {
	return vite.trait("generated", "generate has written the project's files", (engine) =>
		generatedOncePerFile(engine.root, generate(engine.root, { check: false }).pipe(onlyTheStoryLock(engine))),
	);
}

export function screenImportingTheModule() {
	return vite.trait("page", "the page's notes screen imports the notes module instead of its generated client", (engine) =>
		writeFiles(engine.root, VITE_PROJECT.screenImportingTheModule),
	);
}

export function pageImportingTheTagsClient() {
	return vite.trait(
		"page",
		"the page's script also imports the generated client of a tags module whose folder exists and whose module file does not exist yet",
		Effect.fn("BuildStory.pageImportingTheTagsClient")(function* (engine: ViteEngine) {
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			yield* writeFiles(engine.root, VITE_PROJECT.pageImportingTheTagsClient);
			yield* fs.makeDirectory(path.dirname(path.join(engine.root, VITE_PROJECT.tagsModule.path)), { recursive: true });
		}),
	);
}

export function pageImporting(kind: keyof typeof VITE_PROJECT.serverCodePages) {
	return vite.trait("page", `the page's script imports ${kind}`, (engine) => writeFiles(engine.root, VITE_PROJECT.serverCodePages[kind]));
}

export function pageImportingOldForm(kind: keyof typeof VITE_PROJECT.oldFormPages) {
	return vite.trait("page", `the page's script imports ${kind}`, (engine) => writeFiles(engine.root, VITE_PROJECT.oldFormPages[kind]));
}

export function pageImportingOperations(kind: keyof typeof operationImportPages) {
	return vite.trait("page", `the page's script imports ${kind}`, (engine) => writeFiles(engine.root, operationImportPages[kind]));
}

export function billingContractImporting(kind: keyof typeof VITE_PROJECT.reachedThroughBilling) {
	return vite.trait("page", `the page's script imports the old-form contract of the billing folder, which imports ${kind}`, (engine) =>
		writeFiles(engine.root, VITE_PROJECT.reachedThroughBilling[kind]),
	);
}

export function notesTest() {
	return vite.trait("page", "the project has a test file that imports the generated notes wire", (engine) =>
		writeFiles(engine.root, VITE_PROJECT.notesTest),
	);
}

export function pageInTheClientFolder(kind: keyof typeof VITE_PROJECT.clientFolderPages) {
	return vite.trait(
		"page",
		`the page lives in src/client, Vite's root, and its script imports ${kind}`,
		Effect.fn("BuildStory.pageInTheClientFolder")(function* (engine: ViteEngine) {
			const path = yield* Path.Path;
			yield* writeFiles(engine.root, VITE_PROJECT.clientFolderPages[kind]);
			engine.viteRoot = path.join(engine.root, "src", "client");
		}),
	);
}

export function notesTestInTheClientFolder() {
	return vite.trait("page", "the project has a test file in src/client, Vitest's root, that imports the generated notes wire", (engine) =>
		writeFiles(engine.root, VITE_PROJECT.notesTestInTheClientFolder),
	);
}

export function notesTestThroughTheAppConfig() {
	return vite.trait("page", "the project has a test file that imports the generated notes wire and a vitest config made by appTestConfig", (engine) =>
		writeFiles(engine.root, VITE_PROJECT.notesTestThroughTheAppConfig),
	);
}

export function pageImportingConditionalDependency() {
	return vite.trait(
		"page",
		"the page's script imports a dependency that exports a browser entry and a module entry, each beside a default entry",
		(engine) => writeFiles(engine.root, CONDITIONAL_ENTRIES.dependency),
	);
}

export function testImportingModuleEntry() {
	return vite.trait(
		"page",
		"the project has a test file that imports its own subpath that has a module entry beside a default entry, and a vitest config made by appTestConfig",
		(engine) => writeFiles(engine.root, CONDITIONAL_ENTRIES.test),
	);
}

export function solutionTsconfig() {
	return vite.trait(
		"project",
		"the project's tsconfig.json holds no files, only a reference to tsconfig.app.json, which holds the project's settings",
		Effect.fn("BuildStory.solutionTsconfig")(function* (engine: ViteEngine) {
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			const tsconfig = path.join(engine.root, "tsconfig.json");
			yield* writeFiles(engine.root, {
				"tsconfig.app.json": yield* fs.readFileString(tsconfig),
				"tsconfig.json": `${JSON.stringify({ files: [], references: [{ path: "./tsconfig.app.json" }] }, undefined, "\t")}\n`,
			});
		}),
	);
}

export function refusedModule() {
	return vite.trait("project", "the project also has the refused module, whose operations the wire cannot carry exactly", (engine) =>
		writeFiles(
			engine.root,
			Object.fromEntries(Object.entries({ ...MISPLACED_MODULES, ...refusedFiles }).filter(([file]) => file.startsWith("src/"))),
		),
	);
}
