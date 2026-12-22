import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, FileSystem, Path } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { filesUnder } from "#files.ts";
import type { NativeApp } from "#NativeApp.ts";
import type { Platform } from "#projects/platform.ts";
import { notes } from "#test/notes.ts";
import { declarationOf, writeFiles, writePackages } from "#test/notesApp.ts";
import { interruptRelease, type ReleaseOptions, runCli, runRelease } from "#test/release/run.ts";
import { nameOf } from "#test/release/toolAnswers.ts";
import { APPLE_KEY, KEYSTORE_PASSWORD, PLAY_KEY, type PlayApp, type ToolAnswer, type World } from "#test/release/World.ts";
import { commitAll, writeWorld } from "#test/release/writeWorld.ts";

const SECRETS = new Map([
	["the key of App Store Connect", APPLE_KEY.pair.privateKey.split("\n")[1] ?? ""],
	["the key of Google Play", PLAY_KEY.pair.privateKey.split("\n")[1] ?? ""],
	["the keystore's password", KEYSTORE_PASSWORD],
	["the token of Google Play", PLAY_KEY.token],
]);

const SKIPPED = ["node_modules", ".git"];

function secretsIn(text: string): readonly string[] {
	return [...SECRETS].filter(([, secret]) => text.includes(secret)).map(([name]) => name);
}

// Every secret in a file that the release may have left: in the application, its projects, the folder for temporary files and Gradle's own.
const secretsInFiles = Effect.fn("ReleaseStory.secretsInFiles")(function* ({ folder, root }: World) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const places = [root, path.join(folder, "temporary"), path.join(folder, "home/.gradle")];
	const names = yield* Effect.forEach(places, (place) =>
		Effect.map(filesUnder(place, SKIPPED), (files) => files.map((file) => path.join(place, file))),
	);
	const found = yield* Effect.forEach(names.flat(), (file) =>
		Effect.map(fs.readFileString(file), (text) => secretsIn(text).map((secret) => `${secret} in ${file}`)),
	);
	return found.flat();
});

const uploadedFile = Effect.fn("ReleaseStory.uploadedFile")(function* (world: World, content: Uint8Array | undefined) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const kept = path.join(world.root, "ios/releases/app.acme.notes-1.2.0-8.ipa");
	return content !== undefined && Buffer.from(content).equals(yield* fs.readFile(kept)) ? "the signed file" : "another file";
});

export const releases = storyKit({
	create: writeWorld,
	inspect: ({ calls, folder, requests }) => ({ calls: calls.map(nameOf), folder, requests }),
	layer: NodeServices.layer,
	name: "releases of the notes app",
	stages: ["world"],
	verbs: (world, story) => ({
		builds: () => Effect.sync(() => world.calls.map(nameOf).filter((name) => ["-exportArchive", "archive", "gradle"].includes(name))),
		interruptsRelease: (platform: Platform) => {
			story.tell(`the app's author presses Ctrl-C while ${world.silent} does not answer`);
			return interruptRelease(world, platform);
		},
		openEdits: () => Effect.sync(() => world.play.edits.size),
		playTracks: () =>
			Effect.sync(() =>
				Object.fromEntries(
					[...(world.play.apps.get(world.app.id)?.tracks ?? [])].map(([track, held]) => [
						track,
						held.map(({ name, status, versionCodes }) => `${name} ${versionCodes.join()} ${status}`),
					]),
				),
			),
		releases: (platform: Platform, options: ReleaseOptions = {}) => {
			story.tell(`the app's author releases ${platform} build ${options.build ?? 8}${options.dryRun === true ? " as a dry run" : ""}`);
			return runRelease(world, platform, options);
		},
		reviewRunning: () => Effect.sync(() => world.play.apps.get(world.app.id)?.inReview ?? false),
		runs: (...args: readonly string[]) => {
			story.tell(`the app's author runs shivaedev-native ${args.join(" ")}`);
			return runCli(world, args);
		},
		secretsIn: (text: string) => Effect.sync(() => secretsIn(text)),
		secretsInArguments: () =>
			Effect.sync(() => world.calls.flatMap((call) => secretsIn(call.args.join(" ")).map((secret) => `${secret} for ${nameOf(call)}`))),
		secretsInFiles: () => secretsInFiles(world),
		signedFiles: Effect.fn("ReleaseStory.signedFiles")(function* () {
			const path = yield* Path.Path;
			const found = yield* Effect.forEach(["android", "ios"], (platform) => filesUnder(path.join(world.root, platform, "releases")));
			return found.flat();
		}),
		storeRequests: () => Effect.sync(() => [...world.requests]),
		temporaryFiles: Effect.fn("ReleaseStory.temporaryFiles")(function* () {
			const path = yield* Path.Path;
			return (yield* filesUnder(path.join(world.folder, "temporary"))).filter((file) => file !== ".keep");
		}),
		testFlight: () => Effect.forEach(world.apple.uploads, (content) => uploadedFile(world, content)),
	}),
});

export function given(line: string, change: (world: World) => void) {
	return releases.trait("world", line, (world) => Effect.sync(() => change(world)));
}

function setPlayApp(world: World, change: Partial<PlayApp>) {
	const app = world.play.apps.get(world.app.id);
	if (app !== undefined) {
		world.play.apps.set(world.app.id, { ...app, ...change });
	}
}

export const declare = Effect.fn("ReleaseStory.declare")(function* (world: World, app: NativeApp) {
	world.app = app;
	yield* writeFiles(world.root, { "src/nativeApp.ts": declarationOf(app) });
	yield* commitAll(world.root);
});

export function declares(what: string, change: Partial<NativeApp>) {
	return releases.trait("world", `the app's declaration ${what}`, (world) => declare(world, { ...world.app, ...change }));
}

export const withPush = releases.trait("world", "the app declares the push part and lists its plugin", function* (world) {
	const app = { ...world.app, parts: { ...world.app.parts, push: notes.parts.push } };
	yield* writePackages(world.root, app);
	yield* declare(world, app);
});

export const withoutAssociation = releases.trait("world", "the app's declaration has no association", (world) => {
	const { association: _, ...app } = world.app;
	return declare(world, app);
});

export function holds(what: string, file: string, text: string) {
	return releases.trait("world", what, (world) => writeFiles(world.root, { [file]: text }));
}

export function keyInside(name: string) {
	return releases.trait("world", `${name} names a file that git ignores inside the repository`, function* (world) {
		const fs = yield* FileSystem.FileSystem;
		const path = yield* Path.Path;
		const inside = path.join(world.root, "node_modules/key");
		yield* fs.copyFile(world.environment.get(name) ?? "", inside);
		world.environment.set(name, inside);
	});
}

export function unreadable(name: string) {
	return releases.trait("world", `${name} names a file that the user may not read`, (world) =>
		Effect.flatMap(FileSystem.FileSystem, (fs) => fs.chmod(world.environment.get(name) ?? "", 0o000)),
	);
}

export function keyLinkedInside(name: string) {
	return releases.trait("world", `${name} names a link to a file inside the repository`, function* (world) {
		const fs = yield* FileSystem.FileSystem;
		const path = yield* Path.Path;
		const inside = path.join(world.root, "node_modules/key");
		const link = path.join(world.folder, "keys/link");
		yield* fs.copyFile(world.environment.get(name) ?? "", inside);
		yield* fs.symlink(inside, link);
		world.environment.set(name, link);
	});
}

export const nothingIgnored = releases.trait("world", "git does not ignore the generated projects yet", function* ({ root }) {
	yield* writeFiles(root, { ".gitignore": "node_modules/\n" });
	yield* commitAll(root);
});

export const pluginWithOwnPermission = releases.trait("world", "a plugin of the app asks for a permission under the app's id", function* ({ root }) {
	const own = `<manifest xmlns:android="http://schemas.android.com/apk/res/android"><uses-permission android:name="\${applicationId}.permission.OWN" /></manifest>`;
	const manifest: { readonly dependencies?: object } = JSON.parse(
		yield* Effect.flatMap(FileSystem.FileSystem, (fs) => fs.readFileString(`${root}/package.json`)),
	);
	yield* writeFiles(root, {
		"node_modules/notes-plugin/android/src/main/AndroidManifest.xml": own,
		"node_modules/notes-plugin/android/src/main/java/notes/NotesPlugin.java":
			"package notes;\n\n@CapacitorPlugin\npublic class NotesPlugin extends Plugin {}\n",
		"node_modules/notes-plugin/package.json": JSON.stringify({ capacitor: { android: { src: "android" } }, name: "notes-plugin", version: "1.0.0" }),
		"package.json": JSON.stringify({ ...manifest, dependencies: { ...manifest.dependencies, "notes-plugin": "*" } }),
	});
	yield* commitAll(root);
});

export function setTo(name: string, value: string) {
	return given(value === "" ? `${name} is not set` : `${name} is ${value}`, ({ environment }) => environment.set(name, value));
}

export function keychainWithout(what: "certificate" | "password") {
	return given(`the Keychain holds no ${what}`, ({ keychain }) => {
		if (what === "certificate") {
			keychain.identities = ["Apple Development: Notes (QWERTY6789)", "Apple Distribution: Someone (ZZZZZZ9999)"];
		} else {
			keychain.password = undefined;
		}
	});
}

export const keychainLocked = given("the Keychain is locked", ({ keychain }) => {
	keychain.locked = true;
});

export const olderCertificateName = given("the distribution certificate has the name Apple used before", ({ keychain }) => {
	keychain.identities = ["iPhone Distribution: Notes (QWERTY6789)"];
});

export function keychainPassword(password: string) {
	return given("the Keychain holds another password than the keystore's", ({ keychain }) => {
		keychain.password = password;
	});
}

export function uploadCertificate(what: string, certificate: string) {
	return given(`the upload key's certificate ${what}`, ({ keystore }) => {
		keystore.certificate = certificate;
	});
}

export function toolVersion(tool: "java" | "xcode", version: string) {
	return given(`${tool} is version ${version}`, ({ versions }) => {
		versions[tool] = version;
	});
}

export function withoutTool(name: string) {
	return releases.trait("world", `${name} is not installed`, function* ({ folder }) {
		const fs = yield* FileSystem.FileSystem;
		const path = yield* Path.Path;
		yield* fs.remove(path.join(folder, name), { recursive: true });
	});
}

export function builds(what: string, made: World["made"]) {
	return given(`the build makes a file that ${what}`, (world) => {
		world.made = made;
	});
}

export function breaks(name: string, answer: Partial<ToolAnswer> | number) {
	return given(`${name} fails`, ({ broken }) => {
		broken.set(name, typeof answer === "number" ? answer : { exitCode: 1, stderr: "", stdout: "", ...answer });
	});
}

export function neverAnswers(name: string) {
	return given(`${name} gets no answer`, (world) => {
		world.silent = name;
	});
}

export const unknownToPlay = given("Google Play has no app with this id", ({ play }) => play.apps.clear());

export const newestAsApk = given("the newest build in Google Play came as an APK", (world) => setPlayApp(world, { apks: [7] }));

export const withoutBuilds = given("Google Play has the app and no build of it", ({ app, play }) => {
	play.apps.set(app.id, { apks: [], builds: [], draft: true, inReview: false, tracks: new Map() });
});

export const draftInPlay = given("Google Play counts the app as a draft", (world) => setPlayApp(world, { draft: true }));

export const inReview = given("Google Play is reviewing another change of the app", (world) => setPlayApp(world, { inReview: true }));

export const rejectedInPlay = given("Google rejected the app's last change", (world) => setPlayApp(world, { rejected: true }));

export function waitsInPlay(what: string, track: string, state: string) {
	return given(`version 2.0.0 on the track ${track} ${what}`, ({ app, play }) => {
		const lifecycle = `RELEASE_LIFECYCLE_STATE_${state}`;
		play.apps.get(app.id)?.tracks.set(track, [{ lifecycle, name: "2.0.0", status: "completed", versionCodes: ["7"] }]);
	});
}

export const savedDuringBuild = given("somebody saves version 2.0.0 for the public in Play Console while the app is built", (world) =>
	setPlayApp(world, {
		savedDuringBuild: { lifecycle: "RELEASE_LIFECYCLE_STATE_NOT_SENT_FOR_REVIEW", name: "2.0.0", status: "completed", versionCodes: ["7"] },
	}),
);

export const notInvited = given("the service account has no access to the app in Play Console", ({ play }) => {
	play.invited = false;
});

export const unknownToApple = given("App Store Connect has an app only for the id app.acme.notes.beta", ({ apple }) => {
	apple.apps.length = 0;
	apple.apps.push({ builds: ["40"], bundleId: "app.acme.notes.beta" });
});

export const keyWithoutAdmin = given("the API key has the access of a developer", ({ apple }) => {
	apple.access = "developer";
});
