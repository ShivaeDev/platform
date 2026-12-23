import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { googleServicesFor } from "#test/googleServicesFor.ts";
import { notes } from "#test/notes.ts";
import { holds, linkedToPnpmStore, ownPlugin, partWithPlugin, phoneProjects, SCANNER, scannerClass, synced } from "#test/phoneProjects.ts";

const JOURNAL = "org.example.journal";
const HOST = "http://localhost:3000";
const PAGE = { hostname: "app.notes.example.com", logs: "none" };

phoneProjects.it(
	"a second sync writes no file, brings back what somebody edited or deleted, links the app's own plugin again after a change, and git sees none of it",
	[partWithPlugin("updates"), ownPlugin(), holds(".gitignore", Buffer.from("\u00ef\u00bb\u00bf# caf\u00e9\r\n/secret", "latin1")), synced()],
	function* ({ android, differences, edits, generatedFilesGitSees, gitignore, ios, losesExecution, removes, runs, syncs, writtenAt }) {
		const before = yield* writtenAt();
		yield* outcomes([
			["Android", () => android(), { pluginClasses: expect.arrayContaining(["com.example.scanner.ScannerPlugin"]) }],
			["iOS", () => ios(), { plugins: expect.arrayContaining(["NotesScanner"]) }],
			// What the application's own file held stays as it was to the byte.
			[".gitignore", () => gitignore(), "\u00ef\u00bb\u00bf# caf\u00e9\r\n/secret\n/android/\n/ios/\n/dist-native/\n/capacitor.config.json\n"],
			["generated files that git sees", () => generatedFilesGitSees(), []],
			["second sync", () => syncs(), ["android/: current", "ios/: current"]],
			["every file and when it was written", () => writtenAt(), before],
		]);

		yield* edits("android/app/src/main/AndroidManifest.xml", "<manifest />");
		yield* edits("ios/App/CapApp-SPM/Package.swift", "// nothing");
		yield* removes("android/app/src/main/assets/public");
		yield* losesExecution("android/gradlew");
		yield* syncs();
		yield* outcomes([
			["changed files", () => differences(), []],
			["gradlew runs", () => runs("android/gradlew"), true],
		]);

		yield* edits(SCANNER, scannerClass("CodeScannerPlugin"));
		yield* syncs();
		expect((yield* android()).pluginClasses).toContain("com.example.scanner.CodeScannerPlugin");
	},
);

phoneProjects.it(
	"a sync points a plugin at the Capacitor of the app and leaves the file in pnpm's store as it was",
	[linkedToPnpmStore("@capacitor/app")],
	function* ({ reads, stored, syncs }) {
		const before = yield* stored();
		yield* syncs("ios");
		yield* outcomes([
			["the store", () => stored(), before],
			[
				"the app's plugin",
				() => reads("node_modules/@capacitor/app/Package.swift"),
				expect.stringContaining("/ios/App/CapApp-SPM/symlinks/capacitor-ios"),
			],
		]);
		expect(before).not.toContain("CapApp-SPM");
	},
);

phoneProjects.it(
	"an app that was a development build with another id and every part says so and cannot be released, and goes back without a trace",
	[synced()],
	function* ({
		android,
		androidRelease,
		configs,
		declares,
		differences,
		edits,
		firebaseSettings,
		ios,
		push,
		releaseRefusals,
		syncs,
		syncsFor,
		unencryptedHosts,
	}) {
		yield* edits("src/main.ts", 'document.documentElement.lang = "de";\n');
		yield* firebaseSettings(`know the app as ${JOURNAL}`, { text: googleServicesFor(JOURNAL) });
		yield* declares("has another id, links, its app scheme, every part and what its own plugins need on iOS", {
			...notes.app,
			appScheme: true,
			association: { ...notes.association, links: ["/join/*", "/reset-password"] },
			id: JOURNAL,
			ios: notes.ios,
			parts: notes.parts,
		});
		expect(yield* syncsFor(HOST)).toStrictEqual([
			"android/: written",
			"ios/: written",
			expect.stringContaining(`the app talks to ${HOST}`),
			expect.stringMatching(/adb reverse tcp:3000 tcp:3000$/u),
		]);

		const refusal = expect.stringContaining(`generated for ${HOST} and is for development only. Run shivaedev-native sync without --host`);
		const answersAt = [`${HOST}/push/answer`];
		yield* outcomes([
			["Android", () => android(), { name: "Dev Notes" }],
			["iOS", () => ios(), { name: "Dev Notes" }],
			["pages", () => configs(), [PAGE, PAGE]],
			["answers to notifications", () => push(), { android: { answersAt }, ios: { answersAt } }],
			[
				"without encryption",
				() => unencryptedHosts(),
				{ "Android debug": ["localhost"], "Android release": [], "iOS": ["localhost"], "iOS widgets": ["localhost"] },
			],
			["what a release says", () => releaseRefusals(), [refusal, refusal]],
			["Android release", () => androidRelease(), "left out"],
			["changed files", () => differences(), expect.arrayContaining(["android/app/src/main/java/org/example/journal/MainActivity.java"])],
		]);

		yield* edits("src/main.ts", 'document.documentElement.lang = "en";\n');
		yield* declares("is what it was at first", notes.app);
		yield* syncs();

		expect(yield* differences()).toStrictEqual([]);
	},
);
