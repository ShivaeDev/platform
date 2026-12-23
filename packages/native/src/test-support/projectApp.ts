import { Effect, FileSystem, Option, Path } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { filesUnder, linkTarget } from "#files.ts";
import type { NativeApp, PartName } from "#NativeApp.ts";
import { googleServicesFor } from "#test/googleServicesFor.ts";
import { notes } from "#test/notes.ts";
import { declarationOf, putStandInVite, writeFiles, writeNotesApp, writePackages } from "#test/notesApp.ts";
import { partsNamed } from "#test/partsNamed.ts";
import { runInStory } from "#test/runInStory.ts";

export interface PhoneProjects {
	app: NativeApp;
	readonly keys: string;
	remembered: ReadonlyMap<string, string>;
	readonly root: string;
	services: string;
}

// Every file of the application apart from its packages, with its content and when it was last written.
export const filesOf = Effect.fn("NativeStory.filesOf")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const files = yield* filesUnder(root, ["node_modules", ".git"]);
	const entries = yield* Effect.forEach(files, (file) =>
		Effect.gen(function* () {
			const target = yield* linkTarget(path.join(root, file));
			if (Option.isSome(target)) {
				return [file, { content: `link to ${target.value}`, written: "" }] as const;
			}
			const { mtime } = yield* fs.stat(path.join(root, file));
			const content = Buffer.from(yield* fs.readFile(path.join(root, file))).toString("base64");
			return [file, { content, written: Option.match(mtime, { onNone: () => "", onSome: (time) => time.toISOString() }) }] as const;
		}),
	);
	return new Map(entries);
});

export function contentsOf(files: ReadonlyMap<string, { readonly content: string }>): ReadonlyMap<string, string> {
	return new Map([...files].map(([file, { content }]) => [file, content]));
}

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

export function runSync({ root, services }: PhoneProjects, args: readonly string[]) {
	return runInStory(root, ["sync", ...args], { "GOOGLE_SERVICES_FILE": services });
}

export const firstSync = Effect.fn("NativeStory.firstSync")(function* (engine: PhoneProjects) {
	const printed = yield* runSync(engine, []);
	if (typeof printed === "string") {
		return yield* Effect.die(new Error(printed));
	}
	engine.remembered = contentsOf(yield* filesOf(engine.root));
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
	const engine: PhoneProjects = { app: notes.app, keys, remembered: new Map(), root, services };
	return engine;
});
