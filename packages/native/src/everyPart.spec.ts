import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { everyPart } from "#test/everyPart.ts";
import { googleServicesFor } from "#test/googleServicesFor.ts";
import { notes } from "#test/notes.ts";
import { pageCallsPlugin } from "#test/pageColorClaims.ts";
import { pkcs1Pem } from "#test/pkcs1Pem.ts";

const REPLY = '"note", title: "Write", options: [], textInputButtonTitle: "Write", textInputPlaceholder: "What did you do?"';
const STANDING_BUTTONS = [
	'"log", opens: false, title: "Log it"',
	'"other", opens: true, title: "Something else"',
	'"note", opens: true, title: "Write"',
];

everyPart.it(
	"an app that shares only its site's logins opens for nothing but an answer from Google, and its parts ask for no more than to vibrate and to notify",
	[],
	function* ({ android, ios }) {
		yield* outcomes([
			[
				"Android",
				() => android(),
				{
					links: [{ opens: ['android:scheme="com.example.notes.app"'], verified: false }],
					permissions: ["android.permission.INTERNET", "android.permission.POST_NOTIFICATIONS", "android.permission.POST_PROMOTED_NOTIFICATIONS"],
					pluginPermissions: ["android.permission.VIBRATE"],
					plugins: [
						"@aparajita/capacitor-secure-storage",
						"@capacitor/app",
						"@capacitor/haptics",
						"@capacitor/push-notifications",
						"@capawesome/capacitor-app-update",
						"@capgo/capacitor-native-navigation",
						"@capgo/capacitor-updater",
					],
					statements: ['[{"include":"https://notes.example.com/.well-known/assetlinks.json"}]'],
				},
			],
			[
				"iOS",
				() => ios(),
				{
					accessReasons: ["E174.1", "C617.1", "CA92.1"],
					domains: expect.not.arrayContaining(["applinks:notes.example.com"]),
					entitlements: [
						["com.apple.developer.associated-domains", ["webcredentials:notes.example.com"]],
						["aps-environment", "$(APS_ENVIRONMENT)"],
						["com.apple.developer.usernotifications.time-sensitive", true],
						["keychain-access-groups", ["$(AppIdentifierPrefix)com.example.notes", "$(AppIdentifierPrefix)com.example.notes.push"]],
					],
					extensions: {
						Push: { code: "ios/App/Push/Code", id: "com.example.notes.push", runs: "com.apple.usernotifications.service" },
						Standing: {
							code: "ios/App/Standing/Code",
							id: "com.example.notes.standing",
							keychain: ["$(AppIdentifierPrefix)com.example.notes.push"],
							runs: "com.apple.widgetkit-extension",
						},
					},
					plugins: [
						"AparajitaCapacitorSecureStorage",
						"CapacitorApp",
						"CapacitorHaptics",
						"CapacitorPushNotifications",
						"CapawesomeCapacitorAppUpdate",
						"CapgoCapacitorNativeNavigation",
						"CapgoCapacitorUpdater",
					],
				},
			],
		]);
	},
);

everyPart.it("both phones take page updates by the app's own key, and tell the plugin's maker nothing", [], function* ({ updaterSettings }) {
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
});

everyPart.it(
	"both phones draw the declared buttons on a notification, answer the app's own host and keep the key of an install to themselves",
	[],
	function* ({ android, push }) {
		yield* outcomes([
			[
				"Android",
				() => android(),
				{
					classes: ["com.example.notes.PushService", "com.example.notes.PushAnswer"],
					keepsFromCloud: expect.arrayContaining(["sharedpref"]),
					keepsFromNextPhone: expect.arrayContaining(["sharedpref"]),
				},
			],
			[
				"notifications",
				() => push(),
				{
					android: {
						answersAt: ["https://notes.example.com/push/answer"],
						buttons: ['"log", "Log it", false, null', '"other", "Something else", true, null', '"note", "Write", false, "What did you do?"'],
						channel: ['"Reminders"'],
						// Under its own id, so a second delivery replaces the first.
						replaces: ["message.id"],
						settings: googleServicesFor(notes.app.id),
						sounds: ["chime"],
					},
					ios: {
						answersAt: ["https://notes.example.com/push/answer"],
						buttons: ['"log", title: "Log it", options: []', '"other", title: "Something else", options: [.foreground]'],
						environments: ["development", "production"],
						extensionGroups: ["$(AppIdentifierPrefix)com.example.notes.push"],
						extensionVersion: ["$(MARKETING_VERSION)", "$(CURRENT_PROJECT_VERSION)"],
						groups: ["message.k"],
						keyReadable: ["kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly"],
						replies: [REPLY],
						sounds: ["push_chime.wav"],
						standing: {
							allowed: true,
							answersAt: ["https://notes.example.com/push/answer"],
							buttons: STANDING_BUTTONS,
						},
					},
				},
			],
		]);
	},
);

everyPart.it(
	"Android gives the area around the page its color and reports a tap on the selected tab, both open a sign-in page, and an iPhone says its safe area and themes the tab bar",
	[],
	function* ({ androidPageColor, androidWatchesTabs, ios }) {
		const plugin = yield* pageCallsPlugin;
		yield* outcomes([
			[
				"Android's color around the page",
				() => androidPageColor(),
				{
					hears: plugin,
					launchScreenWaits: "for the page's color, 3000 ms at most",
					opensSignIn: true,
					paintsAgainAfterChange: true,
					paintsWhenTold: true,
				},
			],
			["Android's tab bar", () => androidWatchesTabs(), { of: "every button the bar builds", on: plugin, tells: "a tap on the selected tab" }],
			[
				"iPhone",
				() => ios(),
				{
					opensSignIn: plugin,
					placesTabs: "the tab bar's controller",
					saysSafeArea: { of: "the window", on: plugin },
					themesTabBars: { on: plugin, page: "the phone's theme", themed: ["the bar's controller", "the page's scroll view"] },
				},
			],
		]);
	},
);
