import { Deferred, Effect, FileSystem, Path } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import type { NativeApp } from "#NativeApp.ts";
import { googleServicesFor } from "#test/googleServicesFor.ts";
import { notes } from "#test/notes.ts";
import { writeFiles, writeNotesApp } from "#test/notesApp.ts";
import { CERTIFICATES } from "#test/release/certificates.ts";
import { APPLE_KEY, KEYSTORE_PASSWORD, PLAY_KEY, TEAM, type World } from "#test/release/World.ts";

const NOTES: NativeApp = {
	...notes.app,
	association: { appleTeam: TEAM, links: ["/join/*"], playCertificates: [] },
	id: "app.acme.notes",
	origin: "https://notes.acme.app",
	parts: { haptics: true },
};

export const commitAll = Effect.fn("ReleaseStory.commitAll")(function* (root: string) {
	const author = ["-c", "user.name=Notes", "-c", "user.email=notes@notes.test", "-c", "commit.gpgsign=false"];
	yield* commandOutput("git", ["add", "--all"], { cwd: root, extendEnv: true });
	yield* commandOutput("git", [...author, "commit", "--quiet", "--no-verify", "--allow-empty", "--message", "Notes"], { cwd: root, extendEnv: true });
});

function environmentOf(folder: string): Readonly<Record<string, string>> {
	return {
		"ANDROID_HOME": `${folder}/sdk`,
		"ANDROID_SIGNING_KEY_ALIAS": "upload",
		"ANDROID_SIGNING_STORE_FILE": `${folder}/keys/upload.jks`,
		"APPLE_API_ISSUER_ID": APPLE_KEY.issuer,
		"APPLE_API_KEY_ID": APPLE_KEY.id,
		"GOOGLE_SERVICES_FILE": `${folder}/keys/google-services.json`,
		"HOME": `${folder}/home`,
		"JAVA_HOME": `${folder}/java`,
		"PLAY_SERVICE_ACCOUNT_FILE": `${folder}/keys/play.json`,
	};
}

const writeApplication = Effect.fn("ReleaseStory.writeApplication")(function* (root: string) {
	yield* writeNotesApp(root, NOTES);
	yield* writeFiles(root, { ".gitignore": "node_modules/\n/android/\n/ios/\n/dist-native/\n/capacitor.config.json\n" });
	yield* commandOutput("git", ["init", "--quiet"], { cwd: root, extendEnv: true });
	yield* commitAll(root);
});

export const writeWorld = Effect.fn("ReleaseStory.writeWorld")(function* () {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = yield* fs.realPath(yield* fs.makeTempDirectoryScoped({ prefix: "native-release-story-" }));
	const root = path.join(folder, "notes");
	yield* writeFiles(folder, {
		[`home/.appstoreconnect/private_keys/AuthKey_${APPLE_KEY.id}.p8`]: APPLE_KEY.pair.privateKey,
		"keys/google-services.json": googleServicesFor(NOTES.id),
		"keys/play.json": JSON.stringify({ "client_email": PLAY_KEY.email, "private_key": PLAY_KEY.pair.privateKey, "type": "service_account" }),
		"keys/upload.jks": "a keystore",
		"sdk/platforms/android-37.0/android.jar": "",
		"temporary/.keep": "",
	});
	yield* writeApplication(root);
	const released = new Map([["production", [{ name: "1.0.0", status: "completed", versionCodes: ["3"] }]]]);
	const world: World = {
		app: NOTES,
		apple: { access: "admin", apps: [{ builds: ["7"], bundleId: NOTES.id }], uploads: [] },
		broken: new Map(),
		calls: [],
		environment: new Map(Object.entries(environmentOf(folder))),
		feed: 404,
		folder,
		keychain: { identities: [`Apple Distribution: Notes (${TEAM})`], password: KEYSTORE_PASSWORD },
		keystore: { certificate: CERTIFICATES.upload, password: KEYSTORE_PASSWORD },
		made: {},
		notInstalled: new Set(),
		passwordIn1Password: undefined,
		play: {
			apps: new Map([[NOTES.id, { builds: [3, 7], draft: false, inReview: false, tracks: released }]]),
			edits: new Map(),
			invited: true,
			opened: 1,
		},
		produced: undefined,
		reached: yield* Deferred.make<string>(),
		requests: [],
		root,
		silent: undefined,
		versions: { java: "21.0.5", xcode: "27.1" },
	};
	return world;
});
