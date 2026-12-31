import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, FileSystem, Path } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { filesUnder } from "#files.ts";
import type { NativeApp, PartName } from "#NativeApp.ts";
import type { Platform } from "#projects/platform.ts";
import { writeRecord } from "#projects/record.ts";
import { changedTemplate, type TemplateChange } from "#test/changedTemplate.ts";
import { PAGE, putVite, writeFiles } from "#test/notesApp.ts";
import { type Picture, png } from "#test/png.ts";
import { choose, contentsOf, firstSync, newApp, redeclare, runSync, withParts } from "#test/projectApp.ts";
import { projectReadings } from "#test/projectReadings.ts";
import { type Decoder, decoderOf } from "#test/push/decoders.ts";
import { type GoogleServices, placeGoogleServices } from "#test/push/googleServices.ts";
import { runCommandLine } from "#test/runCommandLine.ts";
import { wav } from "#test/wav.ts";

const STORED = "stored-Package.swift";

const putLink = Effect.fn("NativeStory.putLink")(function* (root: string, file: string, target: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const place = path.join(root, file);
	yield* fs.makeDirectory(path.dirname(place), { recursive: true });
	yield* fs.remove(place, { force: true, recursive: true });
	yield* fs.symlink(target, place);
});

export const phoneProjects = storyKit({
	create: newApp,
	inspect: ({ root }) => ({ root }),
	layer: NodeServices.layer,
	name: "phone projects of the notes app",
	stages: ["application", "synced"],
	verbs: (engine, story) => ({
		...projectReadings(engine),
		compiles: (decoder: Decoder) => {
			story.tell(`the compiler of the phone's system builds the generated ${decoder} that opens notifications`);
			return decoderOf(engine.root, decoder);
		},
		declares: (what: string, app: NativeApp) => {
			story.tell(`the declaration now ${what}, and package.json lists the plugins of its parts`);
			return choose(engine, app);
		},
		declaresAlone: (what: string, app: NativeApp) => {
			story.tell(`the declaration now ${what}, and package.json stays as it was`);
			return redeclare(engine, app);
		},
		differences: Effect.fn("NativeStory.differences")(function* () {
			const now = yield* contentsOf(engine.root);
			return [...new Set([...engine.remembered.keys(), ...now.keys()])].filter((file) => engine.remembered.get(file) !== now.get(file));
		}),
		draws: (file: "native/icon.png" | "native/mark.png", what: string, drawn: Picture) => {
			story.tell(`${file} is now ${what}`);
			return writeFiles(engine.root, { [file]: png(drawn) });
		},
		edits: Effect.fn("NativeStory.edits")(function* (file: string, text: string) {
			story.tell(`someone writes ${file} by hand`);
			yield* writeFiles(engine.root, { [file]: text });
		}),
		filesBelow: Effect.fn("NativeStory.filesBelow")(function* (folder: string) {
			const path = yield* Path.Path;
			return yield* filesUnder(path.join(engine.root, folder));
		}),
		firebaseSettings: (what: string, settings: GoogleServices) => {
			story.tell(`Firebase's settings ${what}`);
			return placeGoogleServices(engine, settings);
		},
		generatedFilesGitSees: Effect.fn("NativeStory.generatedFilesGitSees")(function* () {
			const { stdout } = yield* runCommand("git", ["status", "--porcelain", "--untracked-files=all"], { cwd: engine.root, extendEnv: true });
			return stdout
				.split("\n")
				.map((line) => line.slice(3))
				.filter((file) => /^(?:android|capacitor|dist-native|ios)/u.test(file));
		}),
		gitignore: Effect.fn("NativeStory.gitignore")(function* () {
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			return Buffer.from(yield* fs.readFile(path.join(engine.root, ".gitignore"))).toString("latin1");
		}),
		keepsVersionsInCatalog: Effect.fn("NativeStory.keepsVersionsInCatalog")(function* () {
			story.tell("the application now keeps its versions in a pnpm catalog");
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			const file = path.join(engine.root, "package.json");
			yield* fs.writeFileString(file, (yield* fs.readFileString(file)).replaceAll('"*"', '"catalog:"'));
		}),
		losesExecution: Effect.fn("NativeStory.losesExecution")(function* (file: string) {
			story.tell(`${file} is no longer executable`);
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			yield* fs.chmod(path.join(engine.root, file), 0o644);
		}),
		reads: Effect.fn("NativeStory.reads")(function* (file: string) {
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			return yield* fs.readFileString(path.join(engine.root, file));
		}),
		records: (file: string, what: string, recorded: Parameters<typeof wav>[0]) => {
			story.tell(`${file} is now ${what}`);
			return writeFiles(engine.root, { [file]: wav(recorded) });
		},
		remembers: Effect.fn("NativeStory.remembers")(function* () {
			engine.remembered = yield* contentsOf(engine.root);
		}),
		removes: Effect.fn("NativeStory.removes")(function* (file: string) {
			story.tell(`someone deletes ${file}`);
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			yield* fs.remove(path.join(engine.root, file), { recursive: true });
		}),
		runs: (file: string) => Effect.map(runCommand("test", ["-x", file], { cwd: engine.root, extendEnv: true }), ({ exitCode }) => exitCode === 0),
		stored: Effect.fn("NativeStory.stored")(function* () {
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			return yield* fs.readFileString(path.join(engine.keys, STORED));
		}),
		syncs: (...platforms: readonly Platform[]) => {
			story.tell(`the app's author runs shivaedev-native sync ${platforms.join(" ")}`.trimEnd());
			return runSync(engine, platforms);
		},
		syncsFor: (host: string) => {
			story.tell(`the app's author runs shivaedev-native sync --host ${host}`);
			return runSync(engine, ["--host", host]);
		},
		syncsFromShell: () => {
			story.tell("the app's author runs shivaedev-native sync in a shell");
			return runCommandLine(engine.root, ["sync"]);
		},
	}),
});

export function declared(what: string, change: Partial<NativeApp>) {
	return phoneProjects.trait("application", `the notes app ${what}`, (engine) => redeclare(engine, { ...engine.app, ...change }));
}

export function builtByVite() {
	return phoneProjects.trait("application", "Vite builds the page, and no stand-in", ({ root }) => putVite(root));
}

export function partWithPlugin(...names: readonly PartName[]) {
	return phoneProjects.trait("application", `the application declares ${names.join(" and ")} and lists the plugin`, (engine) =>
		choose(engine, withParts(engine.app, names)),
	);
}

export function linked(file: string, target: string) {
	return phoneProjects.trait("application", `${file} is a link to ${target}`, (engine) => putLink(engine.root, file, target));
}

export function holds(file: string, text: Uint8Array | string) {
	return phoneProjects.trait("application", `the application holds its own ${file}`, (engine) => writeFiles(engine.root, { [file]: text }));
}

export function generatedBefore(platform: Platform) {
	return phoneProjects.trait("application", `an earlier sync generated ${platform}/`, ({ root }) => writeRecord(root, platform, { files: [] }));
}

export function pageWithoutSafeAreas() {
	return phoneProjects.trait("application", "the page does not say viewport-fit=cover", (engine) =>
		writeFiles(engine.root, { "index.html": PAGE.replace(", viewport-fit=cover", "") }),
	);
}

export function scannerClass(className: string) {
	return `package com.example.scanner;\n\n@CapacitorPlugin(name = "Scanner")\npublic class ${className} extends Plugin {}\n`;
}

export const SCANNER = "scanner/android/src/main/java/com/example/scanner/Scanner.java";

export function ownPlugin() {
	return phoneProjects.trait("application", "the application lists a native plugin of its own, notes-scanner", function* (engine) {
		const fs = yield* FileSystem.FileSystem;
		const path = yield* Path.Path;
		yield* writeFiles(engine.root, {
			"scanner/Package.swift": "// swift-tools-version: 5.9\n",
			"scanner/package.json": JSON.stringify({
				capacitor: { android: { src: "android" }, ios: { src: "ios" } },
				name: "notes-scanner",
				version: "1.0.0",
			}),
			[SCANNER]: scannerClass("ScannerPlugin"),
		});
		yield* fs.symlink(path.join(engine.root, "scanner"), path.join(engine.root, "node_modules/notes-scanner"));
		const file = path.join(engine.root, "package.json");
		yield* fs.writeFileString(file, (yield* fs.readFileString(file)).replace('"vite": "*"', '"notes-scanner": "*",\n\t\t"vite": "*"'));
	});
}

// pnpm links a package's files to its store, which every project of the computer shares.
export function linkedToPnpmStore(plugin: string) {
	return phoneProjects.trait("application", `pnpm has linked ${plugin}'s Package.swift to its store`, function* ({ keys, root }) {
		const fs = yield* FileSystem.FileSystem;
		const path = yield* Path.Path;
		yield* fs.link(path.join(root, "node_modules", plugin, "Package.swift"), path.join(keys, STORED));
	});
}

export function withoutPackage(name: string) {
	return phoneProjects.trait("application", `the application does not list ${name}`, function* (engine) {
		const fs = yield* FileSystem.FileSystem;
		const path = yield* Path.Path;
		const file = path.join(engine.root, "package.json");
		yield* fs.writeFileString(file, (yield* fs.readFileString(file)).replace(new RegExp(`"${name}": "[^"]+",`, "u"), ""));
	});
}

export function capacitorWithTemplate(what: string, change: TemplateChange) {
	return phoneProjects.trait("application", `the application has Capacitor 9.0.0, whose ${what}`, (engine) => changedTemplate(engine.root, change));
}

export function synced() {
	return phoneProjects.trait("synced", "shivaedev-native sync has written the projects", firstSync);
}
