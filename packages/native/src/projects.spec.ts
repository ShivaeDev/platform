import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notes } from "#test/notes.ts";
import { declared, phoneProjects } from "#test/phoneProjects.ts";

const LINKS = ["/join/*", "/reset-password"] as const;
const EVERY_PLACE = ["root", "file", "database", "sharedpref", "external", "device_root", "device_file", "device_database", "device_sharedpref"];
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
					minimum: ["16.4"],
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
	"an app scheme opens links that start with the app's id in lower case, as browsers write them, on both phones",
	[declared("has the id com.Example.Notes and declares its app scheme", { appScheme: true, id: "com.Example.Notes" })],
	function* ({ android, ios, syncs }) {
		yield* syncs();

		yield* outcomes([
			[
				"Android",
				() => android(),
				{
					links: [{ opens: [expect.stringMatching(/^android:scheme="\$\{appScheme\}"$/u)], verified: false }],
					schemes: ["com.example.notes", "com.example.notes.debug"],
				},
			],
			["iOS", () => ios(), { schemes: ["com.example.notes"] }],
		]);
	},
);

phoneProjects.it(
	"a page's file input can open the camera on Android, which Capacitor has to find and to hand a file through its provider",
	[],
	function* ({ android, syncs }) {
		yield* syncs("android");

		yield* outcomes([
			[
				"Android",
				() => android(),
				{
					fileProvider: {
						authorities: [expect.stringMatching(/^\$\{applicationId\}\.fileprovider$/u)],
						places: ["external-path", "cache-path"],
					},
					findsAppsFor: ["IMAGE_CAPTURE", "VIDEO_CAPTURE"],
					permissions: ["android.permission.INTERNET"],
				},
			],
		]);
	},
);

phoneProjects.it("Android copies nothing of the app to the cloud or to the person's next Android phone", [], function* ({ android, syncs }) {
	yield* syncs("android");

	yield* outcomes([["Android", () => android(), { keepsFromCloud: EVERY_PLACE, keepsFromNextPhone: EVERY_PLACE }]]);
});

const BACKGROUNDS = [
	["light", "#0d1117"],
	["dark", "#f6f8fa"],
] as const;

for (const [text, background] of BACKGROUNDS) {
	phoneProjects.it(
		`the status bar's text is ${text} on the background ${background}`,
		[declared(`has the background ${background}`, { background })],
		function* ({ android, ios, syncs }) {
			yield* syncs();

			yield* outcomes([
				["Android", () => android(), { statusBarText: text }],
				["iOS", () => ios(), { statusBarText: text }],
			]);
		},
	);
}

phoneProjects.it("both launch screens show the mark", [], function* ({ launchPictures, syncs }) {
	yield* syncs();

	expect(yield* launchPictures()).toStrictEqual({ android: "the mark", ios: "the mark" });
});

phoneProjects.it(
	"the window around the page has the app's color under the theme Capacitor gives it on Android",
	[],
	function* ({ androidWindowColor, syncs }) {
		yield* syncs("android");

		expect(yield* androidWindowColor()).toBe("#0d1117");
	},
);
