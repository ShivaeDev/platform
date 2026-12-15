import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notes } from "#test/notes.ts";
import { holds, linked, ownPlugin, phoneProjects, SCANNER, scannerClass, synced } from "#test/phoneProjects.ts";

const LINKS = ["/join/*", "/reset-password"] as const;

phoneProjects.it(
	"a declaration that returns to what it was leaves no trace of what it added or of another id",
	[synced()],
	function* ({ declares, differences, syncs }) {
		yield* declares("has another id, an association with links, its app scheme and what its own plugins need on iOS", {
			...notes.app,
			appScheme: true,
			association: { ...notes.association, links: LINKS },
			id: "org.example.journal",
			ios: notes.ios,
		});
		yield* syncs();
		expect(yield* differences()).toContain("android/app/src/main/java/org/example/journal/MainActivity.java");

		yield* declares("is what it was at first", notes.app);
		yield* syncs();

		expect(yield* differences()).toStrictEqual([]);
	},
);

phoneProjects.it(
	"parts that are added and then removed leave no trace",
	[synced()],
	function* ({ addsParts, android, differences, removesParts, syncs }) {
		yield* addsParts("haptics", "storeUpdates", "tabBar", "updates");
		yield* syncs();
		expect((yield* android()).plugins).toContain("@capacitor/haptics");

		yield* removesParts();
		yield* syncs();

		expect(yield* differences()).toStrictEqual([]);
	},
);

phoneProjects.it("running sync again writes no file, whatever the app declares", [synced()], function* ({ addsParts, syncs, writtenAt }) {
	yield* addsParts("haptics", "storeUpdates", "tabBar", "updates");
	yield* syncs();
	const before = yield* writtenAt();

	yield* outcomes([
		["sync", () => syncs(), ["android/: current", "ios/: current"]],
		["every file and when it was written", () => writtenAt(), before],
	]);
});

phoneProjects.it(
	"sync brings back generated files that were edited or deleted by hand",
	[synced()],
	function* ({ differences, edits, removes, syncs }) {
		yield* edits("android/app/src/main/AndroidManifest.xml", "<manifest />");
		yield* edits("ios/App/CapApp-SPM/Package.swift", "// nothing");
		yield* removes("android/app/src/main/assets/public");
		expect(yield* differences()).not.toStrictEqual([]);

		yield* syncs();

		expect(yield* differences()).toStrictEqual([]);
	},
);

phoneProjects.it("naming a platform writes that project alone", [], function* ({ filesBelow, syncs }) {
	expect(yield* syncs("ios")).toStrictEqual(["ios/: written"]);

	yield* outcomes([
		["iOS project", () => filesBelow("ios"), expect.arrayContaining(["App/App.xcodeproj/project.pbxproj"])],
		["Android project", () => filesBelow("android"), []],
	]);
});

phoneProjects.it("git ignores everything sync generates", [], function* ({ generatedFilesGitSees, syncs }) {
	yield* syncs();

	expect(yield* generatedFilesGitSees()).toStrictEqual([]);
});

phoneProjects.it(
	"sync adds to a .gitignore without changing a byte of what it holds",
	[holds(".gitignore", Buffer.from("\u00ef\u00bb\u00bf# caf\u00e9\r\n/secret", "latin1"))],
	function* ({ gitignore, syncs }) {
		yield* syncs();

		expect(yield* gitignore()).toBe("\u00ef\u00bb\u00bf# caf\u00e9\r\n/secret\n/android/\n/ios/\n/dist-native/\n/capacitor.config.json\n");
	},
);

phoneProjects.it("a machine without git gets the projects, and no .gitignore", [], function* ({ filesBelow, syncsWithoutGit }) {
	yield* outcomes([
		["sync", () => syncsWithoutGit(), ["android/: written", "ios/: written"]],
		[
			"files named .gitignore beside the declaration",
			() => Effect.map(filesBelow("."), (files) => files.filter((file) => file === ".gitignore")),
			[],
		],
	]);
});

phoneProjects.it("a page that returns to what it was leaves no file of another build", [synced()], function* ({ differences, edits, syncs }) {
	yield* edits("src/main.ts", 'document.documentElement.lang = "de";\n');
	yield* syncs();
	expect(yield* differences()).not.toStrictEqual(["src/main.ts"]);

	yield* edits("src/main.ts", 'document.documentElement.lang = "en";\n');
	yield* syncs();

	expect(yield* differences()).toStrictEqual([]);
});

phoneProjects.it("sync makes gradlew executable again when nothing else changed", [synced()], function* ({ losesExecution, runs, syncs }) {
	yield* losesExecution("android/gradlew");

	yield* outcomes([
		["before", () => runs("android/gradlew"), false],
		["sync", () => syncs("android"), ["android/: current"]],
		["after", () => runs("android/gradlew"), true],
	]);
});

phoneProjects.it(
	"a .gitignore that is a link gets the lines in the file it points to, and stays a link",
	[holds("shared/ignored", "/secret\n"), linked(".gitignore", "shared/ignored")],
	function* ({ filesBelow, gitignore, syncs }) {
		yield* syncs();

		yield* outcomes([
			["what git reads", () => gitignore(), "/secret\n/android/\n/ios/\n/dist-native/\n/capacitor.config.json\n"],
			["the files the link leads to", () => filesBelow("shared"), ["ignored"]],
		]);
	},
);

const LINKED = [
	["a folder of a project", "android/app/src/main/java/com/example", "kept"],
	["a file of a project", "ios/App/App/Info.plist", "kept/mine.txt"],
	["a folder Capacitor writes to", "android/app/src/main/assets", "kept"],
	["the settings Capacitor writes for Android", "android/app/src/main/assets/capacitor.config.json", "kept/mine.txt"],
	["the plugins Capacitor lists for Android", "android/app/src/main/assets/capacitor.plugins.json", "kept/mine.txt"],
	["the settings Capacitor writes for iOS", "ios/App/App/capacitor.config.json", "kept/mine.txt"],
	["the plugins Capacitor lists for iOS", "ios/App/CapApp-SPM/Package.swift", "kept/mine.txt"],
	["the built page", "dist-native/page", "kept"],
] as const;

for (const [what, place, target] of LINKED) {
	phoneProjects.it(
		`sync refuses a link in place of ${what}, and leaves what it points to alone`,
		[holds("kept/mine.txt", "mine\n"), synced()],
		function* ({ declares, differences, links, remembers, syncs }) {
			yield* declares("has another id", { ...notes.app, id: "org.example.journal" });
			yield* links(place, `${"../".repeat(place.split("/").length - 1)}${target}`);
			yield* remembers();

			yield* outcomes([
				["sync", () => syncs(), expect.stringContaining(`${place} is a link`)],
				["changed files", () => differences(), []],
			]);
		},
	);
}

phoneProjects.it(
	"a plugin whose code stands behind a link is linked again once that code changes",
	[
		ownPlugin(),
		holds("shared/Torch.java", scannerClass("TorchPlugin")),
		linked("scanner/android/src/main/java/shared", "../../../../../shared"),
		synced(),
	],
	function* ({ android, edits, syncs }) {
		expect(yield* syncs()).toStrictEqual(["android/: current", "ios/: current"]);

		yield* edits("shared/Torch.java", scannerClass("LampPlugin"));
		yield* syncs();

		expect((yield* android()).pluginClasses).toContain("com.example.scanner.LampPlugin");
	},
);

phoneProjects.it(
	"a native plugin of the application's own is linked into both projects, and again once its code changes",
	[ownPlugin(), synced()],
	function* ({ android, edits, ios, syncs }) {
		yield* outcomes([
			["Android", () => android(), { pluginClasses: expect.arrayContaining(["com.example.scanner.ScannerPlugin"]) }],
			["iOS", () => ios(), { plugins: expect.arrayContaining(["NotesScanner"]) }],
		]);

		yield* edits(SCANNER, scannerClass("CodeScannerPlugin"));
		yield* syncs();

		expect((yield* android()).pluginClasses).toContain("com.example.scanner.CodeScannerPlugin");
	},
);
