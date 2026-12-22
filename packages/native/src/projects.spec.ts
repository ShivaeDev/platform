import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notes } from "#test/notes.ts";
import { builtByVite, declared, partWithPlugin, phoneProjects } from "#test/phoneProjects.ts";
import { pkcs1Pem } from "#test/pkcs1Pem.ts";

const EVERY_PLACE = ["root", "file", "database", "sharedpref", "external", "device_root", "device_file", "device_database", "device_sharedpref"];
const PAGE = { hostname: "app.notes.example.com", logs: "none" };

phoneProjects.it(
	"an app that declares only what it has to asks for one permission, keeps its data and logins on the phone, shows its own mark and colors, and never zooms",
	[builtByVite()],
	function* ({ android, androidWindowColor, configs, ios, launchPictures, syncsFromShell, viewports }) {
		expect(yield* syncsFromShell()).toStrictEqual(["android/: written", "ios/: written"]);

		yield* outcomes([
			[
				"Android",
				() => android(),
				{
					// What a file input of the page needs to open the camera.
					fileProvider: {
						authorities: [expect.stringMatching(/^\$\{applicationId\}\.fileprovider$/u)],
						places: ["external-path", "cache-path"],
					},
					findsAppsFor: ["IMAGE_CAPTURE", "VIDEO_CAPTURE"],
					keepsFromCloud: EVERY_PLACE,
					keepsFromNextPhone: EVERY_PLACE,
					links: [],
					name: "Notes",
					permissions: ["android.permission.INTERNET"],
					pluginPermissions: [],
					plugins: ["@aparajita/capacitor-secure-storage", "@capacitor/app"],
					statements: [],
					statusBarText: "light",
				},
			],
			[
				"iOS",
				() => ios(),
				{
					aroundPage: "the page's color",
					collects: ["Name", "EmailAddress"],
					entitled: false,
					minimum: ["16.4"],
					name: "Notes",
					plugins: ["AparajitaCapacitorSecureStorage", "CapacitorApp"],
					purposes: [],
					schemes: [],
					statusBarText: "light",
				},
			],
			["pages", () => configs(), [PAGE, PAGE]],
			[
				"viewports",
				() => viewports(),
				[{ "initial-scale": "1", "maximum-scale": "1", "minimum-scale": "1", "viewport-fit": "cover", "width": "device-width" }],
			],
			["launch screens", () => launchPictures(), { android: "the mark", ios: "the mark" }],
			["window around Android's page", () => androidWindowColor(), "#0d1117"],
		]);
	},
);

phoneProjects.it(
	"the declared links and the app's scheme open the app on both phones, and an iPhone gets what the app's own plugins need",
	[
		declared("has the id com.Example.Notes, links, its app scheme, a light background and what its own plugins need on iOS", {
			appScheme: true,
			association: { ...notes.association, links: ["/join/*", "/reset-password"] },
			background: "#f6f8fa",
			id: "com.Example.Notes",
			ios: notes.ios,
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
						{ opens: [expect.stringMatching(/^android:scheme="\$\{appScheme\}"$/u)], verified: false },
						{
							opens: ['android:host="notes.example.com" android:scheme="https"', 'android:pathPrefix="/join/"', 'android:path="/reset-password"'],
							verified: true,
						},
					],
					// Browsers write a scheme in lower case, whatever the id is.
					schemes: ["com.example.notes", "com.example.notes.debug"],
					statusBarText: "dark",
				},
			],
			[
				"iOS",
				() => ios(),
				{
					entitled: true,
					entitlements: [
						["com.apple.developer.associated-domains", ["webcredentials:notes.example.com", "applinks:notes.example.com"]],
						["com.apple.developer.healthkit", true],
						["com.apple.developer.healthkit.access", []],
						["com.apple.developer.healthkit.background-delivery", true],
					],
					purposes: Object.entries(notes.ios.purposes),
					schemes: ["com.example.notes"],
					statusBarText: "dark",
				},
			],
		]);
	},
);

phoneProjects.it(
	"an app that shares only its site's logins opens none of its links, and its parts bring their plugins and no permission but the one to vibrate",
	[declared("is associated with its site", { association: notes.association }), partWithPlugin("haptics", "storeUpdates", "tabBar")],
	function* ({ android, ios, syncs }) {
		yield* syncs();

		yield* outcomes([
			[
				"Android",
				() => android(),
				{
					links: [],
					permissions: ["android.permission.INTERNET"],
					pluginPermissions: ["android.permission.VIBRATE"],
					plugins: [
						"@aparajita/capacitor-secure-storage",
						"@capacitor/app",
						"@capacitor/haptics",
						"@capawesome/capacitor-app-update",
						"@capgo/capacitor-native-navigation",
					],
					statements: ['[{"include":"https://notes.example.com/.well-known/assetlinks.json"}]'],
				},
			],
			[
				"iOS",
				() => ios(),
				{
					accessReasons: [],
					entitlements: [["com.apple.developer.associated-domains", ["webcredentials:notes.example.com"]]],
					plugins: [
						"AparajitaCapacitorSecureStorage",
						"CapacitorApp",
						"CapacitorHaptics",
						"CapawesomeCapacitorAppUpdate",
						"CapgoCapacitorNativeNavigation",
					],
				},
			],
		]);
	},
);

phoneProjects.it(
	"the updates part tells its plugin the declared key and keeps it from its maker's service, asks for no permission and gives Apple the reasons for what its code reads",
	[partWithPlugin("updates")],
	function* ({ android, ios, syncs, updaterSettings }) {
		yield* syncs();

		const settings = {
			allowManualBundleError: false,
			allowModifyAppId: false,
			allowModifyUrl: false,
			allowPreview: false,
			allowShakeChannelSelector: false,
			autoUpdate: false,
			channelUrl: "",
			"disableJSLogging": true,
			osLogging: false,
			publicKey: pkcs1Pem(notes.parts.updates.publicKey),
			resetWhenUpdate: true,
			shakeMenu: false,
			statsUrl: "",
			updateUrl: "",
			version: expect.stringMatching(/^0\.0\.0\+\d+-[\da-f]{64}$/u),
		};
		expect(yield* updaterSettings()).toStrictEqual([settings, settings]);
		yield* outcomes([
			["Android", () => android(), { permissions: ["android.permission.INTERNET"], pluginPermissions: [] }],
			["iOS", () => ios(), { accessReasons: ["E174.1", "C617.1", "CA92.1"], entitled: false }],
		]);
	},
);
