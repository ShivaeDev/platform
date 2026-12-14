import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notes } from "#test/notes.ts";
import { declared, ownPlugin, phoneProjects, SCANNER, scannerClass, synced } from "#test/phoneProjects.ts";

const LINKS = ["/join/*", "/reset-password"] as const;
const PLUGINS = ["@aparajita/capacitor-secure-storage", "@capacitor/app"];

phoneProjects.it(
	"an app that declares only what it has to gets one permission, no links, no shared logins and the two plugins every app needs",
	[],
	function* ({ android, ios, syncs }) {
		expect(yield* syncs()).toStrictEqual(["android/: written", "ios/: written"]);

		yield* outcomes([
			["Android", () => android(), { links: [], name: "Notes", permissions: ["android.permission.INTERNET"], plugins: PLUGINS, statements: [] }],
			[
				"iOS",
				() => ios(),
				{
					collects: ["Name", "EmailAddress"],
					domains: [],
					entitled: false,
					name: "Notes",
					plugins: ["AparajitaCapacitorSecureStorage", "CapacitorApp"],
					schemes: [],
					usageReasons: [],
				},
			],
		]);
	},
);

phoneProjects.it(
	"an association lets both phones share the site's logins and opens none of its links",
	[declared("is associated with its site", { association: notes.association })],
	function* ({ android, ios, syncs }) {
		yield* syncs();

		yield* outcomes([
			["Android", () => android(), { links: [], statements: ['[{"include":"https://notes.example.com/.well-known/assetlinks.json"}]'] }],
			["iOS", () => ios(), { domains: ["webcredentials:notes.example.com"], entitled: true }],
		]);
	},
);

phoneProjects.it(
	"the links of an association open in the app on both phones, on Android exactly the declared paths",
	[
		declared("is associated with its site and declares the links /join/* and /reset-password", {
			association: { ...notes.association, links: LINKS },
		}),
	],
	function* ({ android, ios, syncs }) {
		yield* syncs();

		yield* outcomes([
			[
				"Android",
				() => android(),
				{
					links: [
						{
							opens: ['android:host="notes.example.com" android:scheme="https"', 'android:pathPrefix="/join/"', 'android:path="/reset-password"'],
							verified: true,
						},
					],
				},
			],
			["iOS", () => ios(), { domains: ["webcredentials:notes.example.com", "applinks:notes.example.com"] }],
		]);
	},
);

phoneProjects.it(
	"an app scheme opens links that start with the build's own id on both phones",
	[declared("declares its app scheme", { appScheme: true })],
	function* ({ android, ios, syncs }) {
		yield* syncs();

		yield* outcomes([
			["Android", () => android(), { links: [{ opens: [expect.stringMatching(/^android:scheme="\$\{applicationId\}"$/u)], verified: false }] }],
			["iOS", () => ios(), { schemes: ["$(PRODUCT_BUNDLE_IDENTIFIER)"] }],
		]);
	},
);

phoneProjects.it(
	"the window around the page has the app's color under the theme Capacitor gives it on Android",
	[],
	function* ({ androidWindowColor, syncs }) {
		yield* syncs("android");

		expect(yield* androidWindowColor()).toBe("#0d1117");
	},
);

phoneProjects.it(
	"a declaration that returns to what it was leaves no trace of what it added or of another id",
	[synced()],
	function* ({ declares, differences, syncs }) {
		yield* declares("has another id, an association with links and its app scheme", {
			...notes.app,
			appScheme: true,
			association: { ...notes.association, links: LINKS },
			id: "org.example.journal",
		});
		yield* syncs();
		expect(yield* differences()).toContain("android/app/src/main/java/org/example/journal/MainActivity.java");

		yield* declares("is what it was at first", notes.app);
		yield* syncs();

		expect(yield* differences()).toStrictEqual([]);
	},
);

phoneProjects.it("running sync again writes no file", [synced()], function* ({ syncs, writtenAt }) {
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
