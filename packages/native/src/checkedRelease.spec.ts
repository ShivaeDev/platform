import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notes } from "#test/notes.ts";
import { CERTIFICATES } from "#test/release/certificates.ts";
import { breaks, builds, declares, releases, withoutAssociation } from "#test/release/story.ts";

const HEADING = "refused: The signed file is not what src/nativeApp.ts and the command ask for:";
const NOTHING_IN_PLAY =
	"Google Play released nothing, so no tester gets build 8 (1.2.0) of app.acme.notes. Run the command again once the cause is gone.";
const NOTHING_IN_APP_STORE = NOTHING_IN_PLAY.replace("Google Play", "App Store Connect");

const OTHER_STATEMENTS = JSON.stringify([{ include: "https://other.acme.app/.well-known/assetlinks.json" }]);

const OTHER_APP = {
	build: "1",
	config: JSON.stringify({ appId: "app.acme.other", server: { hostname: "localhost", url: "http://192.168.1.20:5173" } }),
	id: "app.acme.other",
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
	"- its page has the origin of localhost instead of app.notes.acme.app",
];

releases.it(
	"a signed Android file that is wrong in every way is not uploaded, and the refusal names each mismatch",
	[
		builds("is another app's, for debugging, with the claims of another site", {
			...OTHER_APP,
			debuggable: true,
			links: [[{ host: "notes.acme.app", scheme: "https" }]],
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
			"- it can be debugged: a manifest sets android:debuggable",
			...OTHER_NUMBERS,
			...OTHER_PAGE,
			"- its verified links are https://notes.acme.app/* instead of https://notes.acme.app/join/*",
			`- its asset_statements entry is ${OTHER_STATEMENTS} instead of ${OTHER_STATEMENTS.replace("other.", "notes.")}`,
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
		builds("is another app's, for development, with other entitlements and one more question", {
			...OTHER_APP,
			explanations: ["NSLocationWhenInUseUsageDescription"],
			signature: {
				"com.apple.developer.associated-domains": [],
				"com.apple.developer.healthkit.background-delivery": false,
				"com.apple.developer.team-identifier": "ZZZZZZ9999",
				"get-task-allow": true,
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
			"- it is signed for development",
			...OTHER_NUMBERS,
			...OTHER_PAGE,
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
	"an unsigned Android file that claims a site for an app without an association is not uploaded, although jarsigner ends as if all went well",
	[
		breaks("jarsigner", { exitCode: 0, stdout: "jar is unsigned.\n" }),
		withoutAssociation,
		builds("claims the site", { links: [[{ host: "notes.acme.app", scheme: "https" }, { path: "/join" }]], statements: OTHER_STATEMENTS }),
	],
	function* ({ releases: release, signedFiles }) {
		const printed = yield* release("android");

		expect(printed.split("\n")).toStrictEqual([
			HEADING,
			"- it is not signed",
			"- its verified links are https://notes.acme.app/join instead of none",
			`- it has the asset_statements entry ${OTHER_STATEMENTS}, and the declaration has no association`,
			NOTHING_IN_PLAY,
		]);
		expect(yield* signedFiles()).toStrictEqual([]);
	},
);

releases.it(
	"altool ends as if all went well and says otherwise, and the release believes what it says",
	[breaks("altool", { exitCode: 0, stdout: "UPLOAD FAILED with 1 error\nThe bundle is invalid.\n" })],
	function* ({ releases: release }) {
		expect(yield* release("ios")).toMatch(/^refused: The upload failed:\nUPLOAD FAILED with 1 error\nThe bundle is invalid\./u);
	},
);
