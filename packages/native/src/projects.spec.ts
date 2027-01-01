import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notes } from "#test/notes.ts";
import { builtByVite, declared, phoneProjects } from "#test/phoneProjects.ts";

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
					backsUpBeforeAndroid12: ["false"],
					// What a file input of the page needs to open the camera.
					fileProvider: {
						authorities: [expect.stringMatching(/^\$\{applicationId\}\.fileprovider$/u)],
						places: ["external-path", "cache-path"],
					},
					findsAppsFor: ["IMAGE_CAPTURE", "VIDEO_CAPTURE"],
					keepsFromCloud: EVERY_PLACE,
					keepsFromNextPhone: EVERY_PLACE,
					links: [{ opens: ['android:scheme="com.example.notes.app"'], verified: false }],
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
	"the declared links and the app's scheme open the app on both phones, both ask for the camera and the microphone, and an iPhone gets what the app's own plugins and widgets need",
	[
		declared("has the id com.Example.Notes, links, its app scheme, a light background and what its own plugins and widgets need on iOS", {
			appScheme: true,
			asks: notes.asks,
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
						{ opens: ['android:scheme="com.example.notes.app"'], verified: false },
						{ opens: [expect.stringMatching(/^android:scheme="\$\{appScheme\}"$/u)], verified: false },
						{
							opens: ['android:host="notes.example.com" android:scheme="https"', 'android:pathPrefix="/join/"', 'android:path="/reset-password"'],
							verified: true,
						},
					],
					permissions: [
						"android.permission.INTERNET",
						"android.permission.CAMERA",
						"android.permission.RECORD_AUDIO",
						"android.permission.MODIFY_AUDIO_SETTINGS",
					],
					// Browsers write a scheme in lower case, whatever the id is.
					schemes: ["com.example.notes", "com.example.notes.debug"],
					statusBarText: "dark",
					worksWithout: ["android.hardware.camera", "android.hardware.camera.autofocus", "android.hardware.microphone"],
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
						["keychain-access-groups", ["$(AppIdentifierPrefix)com.Example.Notes"]],
					],
					extensions: {
						Widgets: {
							code: "native/widgets",
							id: "com.Example.Notes.widgets",
							keychain: ["$(AppIdentifierPrefix)com.Example.Notes"],
							runs: "com.apple.widgetkit-extension",
						},
					},
					purposes: [
						["NSCameraUsageDescription", notes.asks.camera],
						["NSMicrophoneUsageDescription", notes.asks.microphone],
						...Object.entries(notes.ios.purposes),
					],
					schemes: ["com.example.notes"],
					statusBarText: "dark",
				},
			],
		]);
	},
);
