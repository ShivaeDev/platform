import process from "node:process";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, FileSystem, Path, Queue, Redacted, Schema, Stream } from "effect";
import { Zip } from "effect/encoding";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { withLive } from "@shivaedev/test/withLive.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { defineNativeApp } from "#defineNativeApp.ts";
import { archivePath, FEED_PATH, PageRelease } from "#feed/PageRelease.ts";
import { pageVersion } from "#feed/PageVersion.ts";
import { verifyRelease } from "#feed/verifyRelease.ts";
import { filesUnder } from "#files.ts";
import type { NativeApp } from "#NativeApp.ts";
import { signRelease } from "#server/feed/signRelease.ts";
import { notes } from "#test/notes.ts";
import { declarationOf, putStandInVite, putVite, writeFiles, writeNotesApp, writePackages } from "#test/notesApp.ts";
import { nativeCheck } from "#test/published/nativeCheck.ts";
import { runCommandLine } from "#test/runCommandLine.ts";
import { runInStory } from "#test/runInStory.ts";
import { startHost } from "#test/startHost.ts";

const KEY_FILE = "keys/update.pem";

interface Published {
	app: NativeApp;
	counted: Queue.Dequeue<{ readonly name: string }> | undefined;
	// Holds the application in `notes` and the private key beside it.
	readonly folder: string;
	host: string | undefined;
	key: string | undefined;
	release: PageRelease | undefined;
}

function rootOf({ folder }: Published) {
	return `${folder}/notes`;
}

const makeKeys = Effect.fn("NativeStory.makeKeys")(function* (engine: Published, file: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const printed = yield* runInStory(rootOf(engine), ["updates", "keys", file]);
	if (typeof printed === "string") {
		return printed;
	}
	const place = path.resolve(rootOf(engine), file);
	const key = yield* fs.readFileString(place);
	const { mode } = yield* fs.stat(place);
	const publicKey = /publicKey: "(?<key>[^"]+)"/u.exec(printed.join("\n"))?.groups?.key ?? "";
	return { key, mode: (mode & 0o777).toString(8), printed, publicKey };
});

const declare = Effect.fn("NativeStory.declare")(function* (engine: Published, publicKey: string) {
	engine.app = { ...notes.app, parts: { updates: { minimumBuild: { android: 4, ios: 2 }, publicKey } } };
	yield* writePackages(rootOf(engine), engine.app);
	yield* writeFiles(rootOf(engine), { "src/nativeApp.ts": declarationOf(engine.app) });
});

function build(engine: Published, key: string | undefined) {
	return runInStory(rootOf(engine), ["updates", "build"], { "NATIVE_UPDATE_KEY": key ?? "" });
}

const nodeAlone = Effect.fn("NativeStory.nodeAlone")(function* () {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = yield* fs.makeTempDirectoryScoped({ prefix: "native-tools-" });
	yield* fs.symlink(process.execPath, path.join(folder, "node"));
	return folder;
});

const buildSite = Effect.fn("NativeStory.buildSite")(function* (engine: Published, key: string) {
	const { exitCode, stderr } = yield* runCommand("node", ["node_modules/vite/bin/vite.js", "build"], {
		cwd: rootOf(engine),
		env: { "NATIVE_UPDATE_KEY": key },
		extendEnv: true,
	});
	if (exitCode !== 0) {
		return yield* Effect.die(new Error(`The site's web build failed: ${stderr}`));
	}
});

function hostOf({ host }: Published) {
	return host === undefined ? Effect.die(new Error("No host runs; call hostStarts first")) : Effect.succeed(host);
}

export const publishedUpdates = storyKit({
	*create() {
		const fs = yield* FileSystem.FileSystem;
		const folder = yield* fs.realPath(yield* fs.makeTempDirectoryScoped({ prefix: "native-updates-" }));
		const engine: Published = { app: notes.app, counted: undefined, folder, host: undefined, key: undefined, release: undefined };
		yield* putStandInVite(rootOf(engine));
		yield* writeNotesApp(rootOf(engine), notes.app);
		yield* runCommand("git", ["init", "--quiet"], { cwd: rootOf(engine), extendEnv: true });
		return engine;
	},
	inspect: ({ folder, release }) => ({ folder, release }),
	layer: NodeServices.layer,
	name: "published updates of the notes app",
	stages: ["declared", "built"],
	verbs: (engine, story) => ({
		archive: Effect.fn("NativeStory.archive")(function* () {
			story.tell("a phone downloads the archive that the release names");
			const response = yield* Effect.flatMap(hostOf(engine), (host) =>
				Effect.promise(() => fetch(`${host}${archivePath(engine.release?.archive ?? "")}`)),
			);
			const sealed: Uint8Array<ArrayBuffer> = new Uint8Array(yield* Effect.promise(() => response.arrayBuffer()));
			const release = engine.release;
			const publicKey = engine.app.parts?.updates?.publicKey ?? "";
			const bytes = release === undefined ? sealed : yield* Effect.try(() => nativeCheck(sealed, release, publicKey));
			const files = yield* Stream.make(bytes).pipe(
				Stream.pipeThroughChannel(Zip.decode()),
				Stream.mapEffect(({ body, header }) => Effect.map(Stream.mkString(Stream.decodeText(body)), (text) => [header.path, text] as const)),
				Stream.runCollect,
			);
			const sha256 = Buffer.from(yield* Effect.promise(() => crypto.subtle.digest("SHA-256", bytes))).toString("hex");
			return { cached: response.headers.get("cache-control"), files: new Map(files), sha256 };
		}),
		builds: (what: "with its key" | "without a key" | "with another key" = "with its key") => {
			story.tell(`the app's author runs shivaedev-native updates build ${what}`);
			return Effect.gen(function* () {
				if (what === "with another key") {
					const other = yield* makeKeys(engine, "../keys/other.pem");
					return yield* build(engine, typeof other === "string" ? undefined : other.key);
				}
				return yield* build(engine, what === "with its key" ? engine.key : undefined);
			});
		},
		builtSiteFiles: () => Effect.flatMap(Path.Path, (path) => filesUnder(path.join(rootOf(engine), "dist"))),
		changesPage: (text: string) => {
			story.tell("the app's author changes the page");
			return writeFiles(rootOf(engine), { "src/main.ts": `document.documentElement.title = ${JSON.stringify(text)};\n` });
		},
		embeddedPage: Effect.fn("NativeStory.embeddedPage")(function* () {
			const fs = yield* FileSystem.FileSystem;
			const { plugins }: { readonly plugins: { readonly CapacitorUpdater: { readonly version: string } } } = JSON.parse(
				yield* fs.readFileString(`${rootOf(engine)}/capacitor.config.json`),
			);
			return pageVersion(plugins.CapacitorUpdater.version).page;
		}),
		feed: Effect.fn("NativeStory.feed")(function* () {
			story.tell("a phone asks the host for an update");
			const response = yield* Effect.flatMap(hostOf(engine), (host) => Effect.promise(() => fetch(`${host}${FEED_PATH}`)));
			if (!response.ok) {
				return { status: response.status };
			}
			const { release }: { readonly release: string | null } = yield* Effect.promise(() => response.json());
			const publicKey = engine.app.parts?.updates?.publicKey ?? "";
			// The build ran on the computer's clock, so the phone that checks it does too.
			engine.release = release === null ? undefined : yield* withLive(verifyRelease(engine.app, publicKey, release));
			return { cached: response.headers.get("cache-control"), release: engine.release };
		}),
		hostBuilds: Effect.fn("NativeStory.hostBuilds")(function* () {
			story.tell("a host's build without git runs vite build and then shivaedev-native updates build, with NATIVE_UPDATE_KEY among its variables");
			const key = engine.key ?? "";
			yield* buildSite(engine, key);
			return yield* runCommandLine(rootOf(engine), ["updates", "build"], { "NATIVE_UPDATE_KEY": key, "PATH": yield* nodeAlone() });
		}),
		hostStarts: Effect.fn("NativeStory.hostStarts")(function* (publicUrl?: string) {
			story.tell(`the host starts with what the build left${publicUrl === undefined ? "" : `, at ${publicUrl}`}`);
			const parts = engine.app.parts?.updates;
			const app = parts === undefined ? defineNativeApp(notes.app) : defineNativeApp({ ...notes.app, parts: { updates: parts } });
			const { counted, errors, url } = yield* startHost(app, `${rootOf(engine)}/dist-updates`, publicUrl);
			engine.counted = counted;
			engine.host = url;
			return errors;
		}),
		lastReleaseMovesAhead: Effect.fn("NativeStory.lastReleaseMovesAhead")(function* (seconds: number) {
			story.tell(`the last release says it was built ${seconds} seconds after this computer's time`);
			const fs = yield* FileSystem.FileSystem;
			const file = `${rootOf(engine)}/dist-updates/release.json`;
			const { release }: { readonly release: string } = JSON.parse(yield* fs.readFileString(file));
			const claims = yield* Schema.decodeUnknownEffect(PageRelease)(JSON.parse(Buffer.from(release.split(".")[1] ?? "", "base64url").toString()));
			const app = engine.app;
			const publicKey = app.parts?.updates?.publicKey ?? "";
			const iat = claims.iat + seconds;
			const token = yield* withLive(signRelease(app, publicKey, { ...claims, iat }, Redacted.make(engine.key ?? "")));
			yield* fs.writeFileString(file, JSON.stringify({ release: token }));
			return iat;
		}),
		makesKeys: (file: string) => {
			story.tell(`the app's author runs shivaedev-native updates keys ${file}`);
			return makeKeys(engine, file);
		},
		phonesAsk: Effect.fn("NativeStory.phonesAsk")(function* (...questions: readonly string[]) {
			story.tell(`phones ask the host with ${questions.join(" and ")}`);
			const host = yield* hostOf(engine);
			yield* Effect.forEach(questions, (question) => Effect.promise(() => fetch(`${host}${FEED_PATH}?${question}`)));
			return engine.counted === undefined ? [] : (yield* Queue.clear(engine.counted)).map(({ name }) => name);
		}),
		publishedFiles: () => Effect.flatMap(Path.Path, (path) => filesUnder(path.join(rootOf(engine), "dist-updates"))),
		status: Effect.fn("NativeStory.status")(function* (path: string) {
			story.tell(`somebody asks the host for ${path}`);
			return yield* Effect.flatMap(hostOf(engine), (host) => Effect.promise(async () => (await fetch(`${host}${path}`)).status));
		}),
		syncs: () => {
			story.tell("the app's author runs shivaedev-native sync android");
			return runInStory(rootOf(engine), ["sync", "android"]);
		},
	}),
});

export function declaresUpdates() {
	return publishedUpdates.trait("declared", "the app declares updates with the key pair that its author made", function* (engine) {
		const made = yield* makeKeys(engine, `../${KEY_FILE}`);
		if (typeof made === "string") {
			return yield* Effect.die(new Error(made));
		}
		engine.key = made.key;
		yield* declare(engine, made.publicKey);
	});
}

export function builtByVite() {
	return publishedUpdates.trait("declared", "Vite builds the page, and no stand-in", (engine) => putVite(rootOf(engine)));
}

export function pageShowsSigningKey() {
	return publishedUpdates.trait("declared", "the page's Vite build writes what it finds in NATIVE_UPDATE_KEY into the page", (engine) =>
		writeFiles(rootOf(engine), {
			"src/main.ts": "document.documentElement.title = 'key: ' + KEY_SEEN;\n",
			"vite.config.js": 'export default { define: { KEY_SEEN: JSON.stringify(process.env.NATIVE_UPDATE_KEY ?? "none") } };\n',
		}),
	);
}
