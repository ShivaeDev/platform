import { Effect, FileSystem, Option, Path, type PlatformError } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { filesUnder, linkTarget } from "#files.ts";
import type { NativeApp, PartName } from "#NativeApp.ts";
import { googleServicesFor } from "#test/googleServicesFor.ts";
import { notes } from "#test/notes.ts";
import { declarationOf, putStandInVite, writeFiles, writeNotesApp, writePackages } from "#test/notesApp.ts";
import { partsNamed } from "#test/partsNamed.ts";
import { runInStory } from "#test/runInStory.ts";
import { type Pnpm, withStoryPnpm } from "#test/storyPnpm.ts";

export interface PhoneProjects {
	app: NativeApp;
	readonly keys: string;
	readonly pnpm: Pnpm;
	remembered: ReadonlyMap<string, string>;
	readonly root: string;
	services: string;
}

// Every file of the application apart from its packages, with its content.
export const contentsOf = Effect.fn("NativeStory.contentsOf")(function* (
	root: string,
): Effect.fn.Return<ReadonlyMap<string, string>, PlatformError.PlatformError, FileSystem.FileSystem | Path.Path> {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const files = yield* filesUnder(root, ["node_modules", ".git"]);
	const entries = yield* Effect.forEach(files, (file) =>
		Effect.gen(function* () {
			const target = yield* linkTarget(path.join(root, file));
			const content = Option.isSome(target) ? `link to ${target.value}` : Buffer.from(yield* fs.readFile(path.join(root, file))).toString("base64");
			return [file, content] as const;
		}),
	);
	return new Map(entries);
});

export function withParts(app: NativeApp, names: readonly PartName[]): NativeApp {
	return { ...app, parts: { ...app.parts, ...partsNamed(names) } };
}

export function redeclare(engine: PhoneProjects, app: NativeApp) {
	engine.app = app;
	return writeFiles(engine.root, { "src/nativeApp.ts": declarationOf(app) });
}

export const choose = Effect.fn("NativeStory.choose")(function* (engine: PhoneProjects, app: NativeApp) {
	yield* redeclare(engine, app);
	yield* writePackages(engine.root, app);
});

export function runSync({ pnpm, root, services }: PhoneProjects, args: readonly string[]) {
	return runInStory(root, ["sync", ...args], { "GOOGLE_SERVICES_FILE": services }, withStoryPnpm(root, pnpm));
}

export const firstSync = Effect.fn("NativeStory.firstSync")(function* (engine: PhoneProjects) {
	const printed = yield* runSync(engine, []);
	if (typeof printed === "string") {
		return yield* Effect.die(new Error(printed));
	}
	engine.remembered = yield* contentsOf(engine.root);
});

// An application that has not run sync yet, in a folder of a repository and with Firebase's settings outside it.
export const newApp = Effect.fn("NativeStory.newApp")(function* () {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const repository = yield* fs.realPath(yield* fs.makeTempDirectoryScoped({ prefix: "native-story-" }));
	const root = path.join(repository, "notes");
	yield* putStandInVite(root);
	yield* writeNotesApp(root, notes.app);
	yield* runCommand("git", ["init", "--quiet"], { cwd: repository, extendEnv: true });
	const keys = yield* fs.realPath(yield* fs.makeTempDirectoryScoped({ prefix: "native-story-keys-" }));
	const services = path.join(keys, "google-services.json");
	yield* fs.writeFileString(services, googleServicesFor(notes.app.id));
	const engine: PhoneProjects = { app: notes.app, keys, pnpm: { asked: [], offline: false }, remembered: new Map(), root, services };
	return engine;
});
