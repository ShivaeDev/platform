import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { googleServicesFor } from "#test/googleServicesFor.ts";
import { notes } from "#test/notes.ts";
import { holds, ownPlugin, partWithPlugin, phoneProjects, SCANNER, scannerClass, synced } from "#test/phoneProjects.ts";
import { googleServices } from "#test/push/googleServices.ts";

const JOURNAL = "org.example.journal";

phoneProjects.it(
	"an app that goes back to what it was leaves no trace of the id, the parts, the links and the page it had in between",
	[googleServices(`know the app as ${JOURNAL}`, { text: googleServicesFor(JOURNAL) }), synced()],
	function* ({ declares, differences, edits, syncs }) {
		yield* edits("src/main.ts", 'document.documentElement.lang = "de";\n');
		yield* declares("has another id, links, its app scheme, every part and what its own plugins need on iOS", {
			...notes.app,
			appScheme: true,
			association: { ...notes.association, links: ["/join/*", "/reset-password"] },
			id: JOURNAL,
			ios: notes.ios,
			parts: notes.parts,
		});
		yield* syncs();
		expect(yield* differences()).toContain("android/app/src/main/java/org/example/journal/MainActivity.java");

		yield* edits("src/main.ts", 'document.documentElement.lang = "en";\n');
		yield* declares("is what it was at first", notes.app);
		yield* syncs();

		expect(yield* differences()).toStrictEqual([]);
	},
);

phoneProjects.it(
	"a second sync writes no file, until the code of the app's own plugin changes and is linked again",
	[partWithPlugin("updates"), ownPlugin(), synced()],
	function* ({ android, edits, ios, syncs, writtenAt }) {
		const before = yield* writtenAt();
		yield* outcomes([
			["Android", () => android(), { pluginClasses: expect.arrayContaining(["com.example.scanner.ScannerPlugin"]) }],
			["iOS", () => ios(), { plugins: expect.arrayContaining(["NotesScanner"]) }],
			["second sync", () => syncs(), ["android/: current", "ios/: current"]],
			["every file and when it was written", () => writtenAt(), before],
		]);

		yield* edits(SCANNER, scannerClass("CodeScannerPlugin"));
		yield* syncs();

		expect((yield* android()).pluginClasses).toContain("com.example.scanner.CodeScannerPlugin");
	},
);

phoneProjects.it(
	"sync brings back generated files that were edited or deleted by hand, and gradlew runs again",
	[synced()],
	function* ({ differences, edits, losesExecution, removes, runs, syncs }) {
		yield* edits("android/app/src/main/AndroidManifest.xml", "<manifest />");
		yield* edits("ios/App/CapApp-SPM/Package.swift", "// nothing");
		yield* removes("android/app/src/main/assets/public");
		yield* losesExecution("android/gradlew");
		expect(yield* differences()).not.toStrictEqual([]);

		yield* syncs();

		yield* outcomes([
			["changed files", () => differences(), []],
			["gradlew runs", () => runs("android/gradlew"), true],
		]);
	},
);

phoneProjects.it(
	"git ignores everything sync generates, and what the .gitignore held before stays as it was to the byte",
	[holds(".gitignore", Buffer.from("\u00ef\u00bb\u00bf# caf\u00e9\r\n/secret", "latin1"))],
	function* ({ generatedFilesGitSees, gitignore, syncs }) {
		yield* syncs();

		yield* outcomes([
			[".gitignore", () => gitignore(), "\u00ef\u00bb\u00bf# caf\u00e9\r\n/secret\n/android/\n/ios/\n/dist-native/\n/capacitor.config.json\n"],
			["generated files that git sees", () => generatedFilesGitSees(), []],
		]);
	},
);
