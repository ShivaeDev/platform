import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import type { PartName } from "#NativeApp.ts";
import { notes } from "#test/notes.ts";
import { declared, phoneProjects, synced } from "#test/phoneProjects.ts";
import type { androidClaims, iosClaims } from "#test/projectClaims.ts";

const LINKS = ["/join/*", "/reset-password"] as const;
const EVERY_PLACE = ["root", "file", "database", "sharedpref", "external", "device_root", "device_file", "device_database", "device_sharedpref"];
const PLUGINS = ["@aparajita/capacitor-secure-storage", "@capacitor/app"];

phoneProjects.it(
	"an app that declares only what it has to gets one permission, no links, no shared logins and the two plugins every app needs",
	[],
	function* ({ android, ios, syncs }) {
		expect(yield* syncs()).toStrictEqual(["android/: written", "ios/: written"]);

		yield* outcomes([
			[
				"Android",
				() => android(),
				{
					links: [],
					name: "Notes",
					permissions: ["android.permission.INTERNET"],
					pluginPermissions: [],
					plugins: PLUGINS,
					statements: [],
				},
			],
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
					purposes: [],
					schemes: [],
				},
			],
		]);
	},
);

// The author's own two files, what Capacitor writes to link a plugin, and the record that sync keeps of it.
const CHANGED_BY_ANY_PART = [
	"android/.shivaedev-native.json",
	"android/app/capacitor.build.gradle",
	"android/app/src/main/assets/capacitor.plugins.json",
	"android/capacitor.settings.gradle",
	"ios/.shivaedev-native.json",
	"ios/App/App/capacitor.config.json",
	"ios/App/CapApp-SPM/Package.swift",
	"package.json",
	"src/nativeApp.ts",
];

interface AddedPart {
	readonly adds: string;
	readonly android: Partial<Effect.Success<ReturnType<typeof androidClaims>>>;
	readonly changes?: readonly string[];
	readonly ios: Partial<Effect.Success<ReturnType<typeof iosClaims>>>;
	readonly part: PartName;
}

const PARTS: readonly AddedPart[] = [
	{
		adds: "the plugin that may vibrate the phone",
		android: {
			pluginPermissions: ["android.permission.VIBRATE"],
			plugins: ["@aparajita/capacitor-secure-storage", "@capacitor/app", "@capacitor/haptics"],
		},
		ios: { plugins: ["AparajitaCapacitorSecureStorage", "CapacitorApp", "CapacitorHaptics"] },
		part: "haptics",
	},
	{
		adds: "its plugin, native code of the app's own and an extension for the iPhone, and asks Android for one permission",
		android: {
			classes: ["com.example.notes.PushService", "com.example.notes.PushAnswer"],
			permissions: ["android.permission.INTERNET", "android.permission.POST_NOTIFICATIONS"],
			pluginPermissions: [],
			plugins: ["@aparajita/capacitor-secure-storage", "@capacitor/app", "@capacitor/push-notifications"],
		},
		changes: [
			"android/app/build.gradle",
			"android/app/google-services.json",
			"android/app/src/main/AndroidManifest.xml",
			"android/app/src/main/assets/capacitor.config.json",
			...["MainActivity", "NativePush", "PushAnswer", "PushKey", "PushMessage", "PushNotices", "PushSeal", "PushService"].map(
				(name) => `android/app/src/main/java/com/example/notes/${name}.java`,
			),
			"android/app/src/main/res/drawable/push_mark.xml",
			"capacitor.config.json",
			"ios/App/App.xcodeproj/project.pbxproj",
			"ios/App/App/App.entitlements",
			"ios/App/App/AppDelegate.swift",
			"ios/App/App/PushNotifications.swift",
			"ios/App/App/SceneDelegate.swift",
			...["Info.plist", "NotificationService.swift", "Push.entitlements", "PushKey.swift", "PushSeal.swift"].map((name) => `ios/App/Push/${name}`),
		],
		ios: {
			entitlements: [
				["aps-environment", "$(APS_ENVIRONMENT)"],
				["keychain-access-groups", ["$(AppIdentifierPrefix)com.example.notes", "$(AppIdentifierPrefix)com.example.notes.push"]],
			],
			plugins: ["AparajitaCapacitorSecureStorage", "CapacitorApp", "CapacitorPushNotifications"],
		},
		part: "push",
	},
	{
		adds: "its plugin without a permission",
		android: { pluginPermissions: [], plugins: ["@aparajita/capacitor-secure-storage", "@capacitor/app", "@capawesome/capacitor-app-update"] },
		ios: { plugins: ["AparajitaCapacitorSecureStorage", "CapacitorApp", "CapawesomeCapacitorAppUpdate"] },
		part: "storeUpdates",
	},
	{
		adds: "its plugin without a permission",
		android: { pluginPermissions: [], plugins: ["@aparajita/capacitor-secure-storage", "@capacitor/app", "@capgo/capacitor-native-navigation"] },
		ios: { plugins: ["AparajitaCapacitorSecureStorage", "CapacitorApp", "CapgoCapacitorNativeNavigation"] },
		part: "tabBar",
	},
	{
		adds: "its plugin, the settings that keep it from calling its maker and Apple's three reasons for what its code reads",
		android: { pluginPermissions: [], plugins: ["@aparajita/capacitor-secure-storage", "@capacitor/app", "@capgo/capacitor-updater"] },
		changes: [
			"android/app/src/main/assets/capacitor.config.json",
			"android/app/src/main/assets/public/index.html",
			"android/app/src/main/assets/public/ota-builtin-hashes.json",
			"capacitor.config.json",
			"dist-native/page/index.html",
			"ios/App/App/PrivacyInfo.xcprivacy",
			"ios/App/App/public/index.html",
			"ios/App/App/public/ota-builtin-hashes.json",
		],
		ios: {
			accessReasons: ["E174.1", "C617.1", "CA92.1"],
			plugins: ["AparajitaCapacitorSecureStorage", "CapacitorApp", "CapgoCapacitorUpdater"],
		},
		part: "updates",
	},
];

for (const { adds, android: onAndroid, changes = [], ios: onIos, part } of PARTS) {
	phoneProjects.it(
		`the ${part} part adds ${adds}, and changes no other file`,
		[synced()],
		function* ({ addsParts, android, differences, ios, syncs }) {
			yield* addsParts(part);
			yield* syncs();

			yield* outcomes([
				["Android", () => android(), { permissions: ["android.permission.INTERNET"], ...onAndroid }],
				["iOS", () => ios(), onIos],
				[
					"changed files",
					() => Effect.map(differences(), (files) => files.toSorted((left, right) => left.localeCompare(right))),
					[...CHANGED_BY_ANY_PART, ...changes].toSorted((left, right) => left.localeCompare(right)),
				],
			]);
		},
	);
}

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

phoneProjects.it("an iPhone gives the area around the page the page's own color", [], function* ({ ios, syncs }) {
	yield* syncs("ios");

	expect(yield* ios()).toMatchObject({ aroundPage: "the page's color" });
});
