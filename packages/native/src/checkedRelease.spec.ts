import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notes } from "#test/notes.ts";
import { CERTIFICATES } from "#test/release/certificates.ts";
import { takesUpdates } from "#test/release/servedUpdates.ts";
import { breaks, builds, declares, releases, withPush } from "#test/release/story.ts";

const HEADING = "refused: The signed file is not what src/nativeApp.ts and the command ask for:";
const NOTHING_IN_PLAY =
	"Google Play released nothing, so no tester gets build 8 (1.2.0) of app.acme.notes. Run the command again once the cause is gone.";
const NOTHING_IN_APP_STORE = NOTHING_IN_PLAY.replace("Google Play", "App Store Connect");

const OTHER_STATEMENTS = JSON.stringify([{ include: "https://other.acme.app/.well-known/assetlinks.json" }]);

const OTHER_APP = {
	build: "1",
	config: { appId: "app.acme.other", server: { hostname: "localhost", url: "http://192.168.1.20:5173" } },
	id: "app.acme.other",
	updater: { allowModifyUrl: true, persistModifyUrl: true, publicKey: undefined, statsUrl: undefined, version: undefined },
	version: "1.0.0",
};
const OTHER_NUMBERS = [
	"- its id is app.acme.other instead of app.acme.notes",
	"- its version is 1.0.0 instead of 1.2.0",
	"- its build number is 1 instead of 8",
];
const OTHER_PAGE = [
	"- The app loads its page from http://192.168.1.20:5173.",
	"- its page belongs to the app app.acme.other instead of app.acme.notes",
	"- its updater's plugin is set up otherwise in allowModifyUrl, statsUrl, publicKey, persistModifyUrl, so it could take pages that the key did not sign or report to its maker",
	"- it does not know when its page was built, so it could not tell a newer one",
	"- its page has the origin of localhost instead of app.notes.acme.app",
];

releases.it(
	"a signed Android file that is wrong in every way is not uploaded, and the refusal names each mismatch",
	[
		withPush,
		takesUpdates("it takes"),
		builds("is another app's, with the claims of another site and Firebase app, and without what the declaration asks for", {
			...OTHER_APP,
			addsClass: "com.capacitorjs.plugins.pushnotifications.MessagingService",
			googleAppId: "1:999:android:9",
			links: [[{ host: "notes.acme.app", scheme: "https" }]],
			loses: ["android.permission.INTERNET", "app.acme.notes.PushService"],
			permissions: ["android.permission.CAMERA"],
			signer: CERTIFICATES.other,
			statements: OTHER_STATEMENTS,
		}),
	],
	function* ({ playTracks, releases: release, signedFiles }) {
		const printed = yield* release("android");

		expect(printed.split("\n")).toStrictEqual([
			HEADING,
			expect.stringMatching(/^- its signer is \S+ instead of \S+, the certificate of upload$/u),
			...OTHER_NUMBERS,
			...OTHER_PAGE,
			"- its list of verified links is https://notes.acme.app/* instead of https://notes.acme.app/join/*",
			`- its asset_statements entry is ${OTHER_STATEMENTS} instead of ${OTHER_STATEMENTS.replace("other.", "notes.")}`,
			"- it has no app.acme.notes.PushService",
			"- it still has com.capacitorjs.plugins.pushnotifications.MessagingService, which takes the messages of the app's own class",
			expect.stringMatching(/^- its google_app_id is 1:999:android:9 instead of 1:000000000000:android/u),
			"- it does not ask for android.permission.INTERNET",
			expect.stringMatching(
				/^- it asks for android\.permission\.CAMERA, which neither the declaration nor the manifest of a plugin in package\.json does/u,
			),
			NOTHING_IN_PLAY,
		]);
		yield* outcomes([
			["tracks", () => playTracks(), { production: ["1.0.0 3 completed"] }],
			["signed files", () => signedFiles(), []],
		]);
	},
);

releases.it(
	"a signed iOS file that is wrong in every way is not uploaded, and the refusal names each mismatch",
	[
		declares("names what the app's own plugins need on iOS", { ios: notes.ios }),
		withPush,
		takesUpdates("it takes"),
		builds("is another app's, for development, with other entitlements, questions and an older extension", {
			...OTHER_APP,
			explanations: ["NSLocationWhenInUseUsageDescription"],
			extension: {
				properties: { "CFBundleShortVersionString": "1.0", "CFBundleVersion": "1" },
				signature: { "keychain-access-groups": ["QWERTY6789.app.acme.notes"] },
			},
			loses: ["NSCameraUsageDescription"],
			signature: {
				"aps-environment": "development",
				"com.apple.developer.associated-domains": [],
				"com.apple.developer.healthkit.background-delivery": false,
				"com.apple.developer.team-identifier": "ZZZZZZ9999",
			},
		}),
	],
	function* ({ releases: release, signedFiles, testFlight }) {
		const printed = yield* release("ios");

		expect(printed.split("\n")).toStrictEqual([
			HEADING,
			"- its signing team is ZZZZZZ9999 instead of QWERTY6789",
			'- its entitlement com.apple.developer.associated-domains is [] instead of ["webcredentials:notes.acme.app","applinks:notes.acme.app"]',
			"- its entitlement com.apple.developer.healthkit.background-delivery is false instead of true",
			"- its entitlement aps-environment is development instead of production",
			...OTHER_NUMBERS,
			'- of its extension Push, its entitlement keychain-access-groups is ["QWERTY6789.app.acme.notes"] instead of ["QWERTY6789.app.acme.notes.push"]',
			"- of its extension Push, its version is 1.0 instead of 1.2.0",
			"- of its extension Push, its build number is 1 instead of 8",
			...OTHER_PAGE,
			"- it does not explain NSCameraUsageDescription",
			"- it asks for NSLocationWhenInUseUsageDescription, which the declaration does not",
			NOTHING_IN_APP_STORE,
		]);
		yield* outcomes([
			["TestFlight", () => testFlight(), []],
			["signed files", () => signedFiles(), []],
		]);
	},
);

releases.it(
	"an unsigned Android file is not uploaded, although jarsigner ends as if all went well",
	[breaks("jarsigner", { exitCode: 0, stdout: "jar is unsigned.\n" })],
	function* ({ releases: release, signedFiles }) {
		yield* outcomes([
			["release", () => release("android"), [HEADING, "- it is not signed", NOTHING_IN_PLAY].join("\n")],
			["signed files", () => signedFiles(), []],
		]);
	},
);
