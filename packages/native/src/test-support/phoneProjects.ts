import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, FileSystem, Option, Path } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { filesUnder, linkTarget } from "#files.ts";
import type { NativeApp, PartName } from "#NativeApp.ts";
import type { Platform } from "#projects/platform.ts";
import { androidWatchesTabs } from "#test/androidWatchesTabs.ts";
import { androidRelease, configs, releaseRefusals, updaterSettings } from "#test/buildClaims.ts";
import { changedTemplate, type TemplateChange } from "#test/changedTemplate.ts";
import { googleServicesFor } from "#test/googleServicesFor.ts";
import { notes } from "#test/notes.ts";
import { declarationOf, PAGE, writeFiles, writeNotesApp, writePackages } from "#test/notesApp.ts";
import { androidPageColor } from "#test/pageColorClaims.ts";
import { partsNamed } from "#test/partsNamed.ts";
import { type Picture, png } from "#test/png.ts";
import { androidClaims, androidWindowColor, iosClaims, launchPictures } from "#test/projectClaims.ts";
import { pushClaims } from "#test/push/claims.ts";
import { type Decoder, openedBy } from "#test/push/decoders.ts";
import { runSync } from "#test/runSync.ts";
import { unencryptedHosts } from "#test/unencryptedHosts.ts";
import { viewportsOf } from "#test/viewportsOf.ts";

interface PhoneProjects {
	app: NativeApp;
	remembered: ReadonlyMap<string, string>;
	readonly root: string;
	services: string;
}

// Every file of the application apart from its packages, with its content and when it was last written.
const filesOf = Effect.fn("NativeStory.filesOf")(function* (root: string) {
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

function contentsOf(files: ReadonlyMap<string, { readonly content: string }>): ReadonlyMap<string, string> {
	return new Map([...files].map(([file, { content }]) => [file, content]));
}

const putLink = Effect.fn("NativeStory.putLink")(function* (root: string, file: string, target: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const place = path.join(root, file);
	yield* fs.makeDirectory(path.dirname(place), { recursive: true });
	yield* fs.remove(place, { force: true, recursive: true });
	yield* fs.symlink(target, place);
});

function withParts(app: NativeApp, names: readonly PartName[]): NativeApp {
	return { ...app, parts: { ...app.parts, ...partsNamed(names) } };
}

function withoutParts({ parts: _, ...app }: NativeApp): NativeApp {
	return app;
}

const choose = Effect.fn("NativeStory.choose")(function* (engine: PhoneProjects, app: NativeApp) {
	engine.app = app;
	yield* writeFiles(engine.root, { "src/nativeApp.ts": declarationOf(app) });
	yield* writePackages(engine.root, app);
});

export const phoneProjects = storyKit({
	*create() {
		const fs = yield* FileSystem.FileSystem;
		const path = yield* Path.Path;
		const root = yield* fs.realPath(yield* fs.makeTempDirectoryScoped({ prefix: "native-story-" }));
		yield* writeNotesApp(root, notes.app);
		yield* runCommand("git", ["init", "--quiet"], { cwd: root, extendEnv: true });
		const services = path.join(yield* fs.realPath(yield* fs.makeTempDirectoryScoped({ prefix: "native-story-keys-" })), "google-services.json");
		yield* fs.writeFileString(services, googleServicesFor(notes.app.id));
		const engine: PhoneProjects = { app: notes.app, remembered: new Map(), root, services };
		return engine;
	},
	inspect: ({ root }) => ({ root }),
	layer: NodeServices.layer,
	name: "phone projects of the notes app",
	stages: ["application", "synced"],
	verbs: (engine, story) => ({
		addsParts: (...names: readonly PartName[]) => {
			story.tell(`the app's author adds ${names.join(" and ")} with the plugin`);
			return choose(engine, withParts(engine.app, names));
		},
		android: () => androidClaims(engine.root),
		androidPageColor: () => androidPageColor(engine.root, engine.app.id),
		androidRelease: () => androidRelease(engine.root),
		androidWatchesTabs: () => androidWatchesTabs(engine.root, engine.app.id),
		androidWindowColor: () => androidWindowColor(engine.root),
		buildsSite: Effect.fn("NativeStory.buildsSite")(function* () {
			story.tell("the app's author builds the website with vite build");
			const { exitCode, stderr } = yield* runCommand("node", ["node_modules/vite/bin/vite.js", "build"], { cwd: engine.root, extendEnv: true });
			return exitCode === 0 ? "built" : stderr;
		}),
		configs: () => configs(engine.root),
		declares: Effect.fn("NativeStory.declares")(function* (what: string, app: NativeApp) {
			story.tell(`the declaration now ${what}`);
			engine.app = app;
			yield* writeFiles(engine.root, { "src/nativeApp.ts": declarationOf(app) });
		}),
		differences: Effect.fn("NativeStory.differences")(function* () {
			const now = contentsOf(yield* filesOf(engine.root));
			return [...new Set([...engine.remembered.keys(), ...now.keys()])].filter((file) => engine.remembered.get(file) !== now.get(file));
		}),
		edits: Effect.fn("NativeStory.edits")(function* (file: string, text: string) {
			story.tell(`someone writes ${file} by hand`);
			yield* writeFiles(engine.root, { [file]: text });
		}),
		filesBelow: Effect.fn("NativeStory.filesBelow")(function* (folder: string) {
			const path = yield* Path.Path;
			return yield* filesUnder(path.join(engine.root, folder));
		}),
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
		ios: () => iosClaims(engine.root),
		launchPictures: () => launchPictures(engine.root),
		links: Effect.fn("NativeStory.links")(function* (file: string, target: string) {
			story.tell(`someone puts a link to ${target} in place of ${file}`);
			yield* putLink(engine.root, file, target);
		}),
		losesExecution: Effect.fn("NativeStory.losesExecution")(function* (file: string) {
			story.tell(`${file} is no longer executable`);
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			yield* fs.chmod(path.join(engine.root, file), 0o644);
		}),
		opens: (decoder: Decoder, key: string, sealed: string) => openedBy(engine.root, decoder, key, sealed),
		push: () => pushClaims(engine.root, engine.app.id),
		releaseRefusals: () => releaseRefusals(engine.root),
		remembers: Effect.fn("NativeStory.remembers")(function* () {
			engine.remembered = contentsOf(yield* filesOf(engine.root));
		}),
		removes: Effect.fn("NativeStory.removes")(function* (file: string) {
			story.tell(`someone deletes ${file}`);
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			yield* fs.remove(path.join(engine.root, file), { recursive: true });
		}),
		removesParts: () => {
			story.tell("the app's author removes every part with its plugin");
			return choose(engine, withoutParts(engine.app));
		},
		runs: (file: string) => Effect.map(runCommand("test", ["-x", file], { cwd: engine.root, extendEnv: true }), ({ exitCode }) => exitCode === 0),
		syncs: (...platforms: readonly Platform[]) => {
			story.tell(`the app's author runs shivaedev-native sync ${platforms.join(" ")}`.trimEnd());
			return runSync(engine, platforms);
		},
		syncsFor: (host: string) => {
			story.tell(`the app's author runs shivaedev-native sync --host ${host}`);
			return runSync(engine, ["--host", host]);
		},
		syncsWithoutGit: Effect.fn("NativeStory.syncsWithoutGit")(function* () {
			story.tell("the app's author runs shivaedev-native sync on a machine without git");
			const path = yield* Path.Path;
			const tools = path.join(engine.root, "node_modules/.tools");
			for (const tool of ["gzip", "node", "tar"]) {
				const { stdout } = yield* runCommand("which", [tool], { extendEnv: true });
				yield* putLink(tools, tool, stdout.trim());
			}
			return yield* runSync(engine, [], tools);
		}),
		unencryptedHosts: () => unencryptedHosts(engine.root),
		updaterSettings: () => updaterSettings(engine.root),
		viewports: (folder: "dist" | "dist-native/page") => viewportsOf(engine.root, `${folder}/index.html`),
		writtenAt: () => Effect.map(filesOf(engine.root), (files) => [...files].map(([file, { written }]) => `${file} at ${written}`)),
	}),
});

export function declared(what: string, change: Partial<NativeApp>) {
	return phoneProjects.trait("application", `the notes app ${what}`, (engine) => {
		engine.app = { ...engine.app, ...change };
		return writeFiles(engine.root, { "src/nativeApp.ts": declarationOf(engine.app) });
	});
}

export function partWithPlugin(...names: readonly PartName[]) {
	return phoneProjects.trait("application", `the application declares ${names.join(" and ")} and lists the plugin`, (engine) =>
		choose(engine, withParts(engine.app, names)),
	);
}

// The plugin is in the application's package.json and the declaration does not name its part.
export function pluginWithoutPart(name: PartName) {
	return phoneProjects.trait("application", `the application lists the plugin of ${name} and does not declare the part`, (engine) =>
		writePackages(engine.root, withParts(engine.app, [name])),
	);
}

export function catalogVersions() {
	return phoneProjects.trait("application", "the application keeps its versions in a pnpm catalog", function* (engine) {
		const fs = yield* FileSystem.FileSystem;
		const path = yield* Path.Path;
		const file = path.join(engine.root, "package.json");
		yield* fs.writeFileString(file, (yield* fs.readFileString(file)).replaceAll('"*"', '"catalog:"'));
	});
}

export function declaredAs(what: string, text: string) {
	return phoneProjects.trait("application", `the declaration ${what}`, (engine) => writeFiles(engine.root, { "src/nativeApp.ts": text }));
}

export function linked(file: string, target: string) {
	return phoneProjects.trait("application", `${file} is a link to ${target}`, (engine) => putLink(engine.root, file, target));
}

export function holds(file: string, text: Uint8Array | string) {
	return phoneProjects.trait("application", `the application holds its own ${file}`, (engine) => writeFiles(engine.root, { [file]: text }));
}

export function picture(file: "native/icon.png" | "native/mark.png", what: string, drawn: Picture) {
	return phoneProjects.trait("application", `${file} is ${what}`, (engine) => writeFiles(engine.root, { [file]: png(drawn) }));
}

export function pageWithoutSafeAreas() {
	return phoneProjects.trait("application", "the page does not say viewport-fit=cover", (engine) =>
		writeFiles(engine.root, { "index.html": PAGE.replace(", viewport-fit=cover", "") }),
	);
}

export function pageWithViewport(what: string, ...metas: readonly string[]) {
	return phoneProjects.trait("application", `the page's viewport ${what}`, (engine) =>
		writeFiles(engine.root, { "index.html": PAGE.replace(/<meta name="viewport"[^>]*>/u, metas.join("\n\t\t")) }),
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
	return phoneProjects.trait("synced", "shivaedev-native sync has written the projects", function* (engine) {
		const printed = yield* runSync(engine, []);
		if (typeof printed === "string") {
			return yield* Effect.die(new Error(printed));
		}
		engine.remembered = contentsOf(yield* filesOf(engine.root));
	});
}
