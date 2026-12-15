import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import type { Platform } from "#projects/platform.ts";
import { notes } from "#test/notes.ts";
import { CERTIFICATES } from "#test/release/certificates.ts";
import { breaks, builds, declares, releases, withoutAssociation } from "#test/release/story.ts";

const OTHER_HOST = JSON.stringify({ appId: "app.acme.notes", server: { hostname: "localhost" } });
const LIVE_RELOAD = JSON.stringify({ appId: "app.acme.notes", server: { hostname: "app.notes.acme.app", url: "http://192.168.1.20:5173" } });

const OTHER_STATEMENTS = JSON.stringify([{ include: "https://other.acme.app/.well-known/assetlinks.json" }]);

const EITHER: readonly (readonly [string, Parameters<typeof builds>[1], RegExp])[] = [
	["has another id", { id: "app.acme.other" }, /its id is app\.acme\.other instead of app\.acme\.notes/u],
	["has another version", { version: "1.0.0" }, /its version is 1\.0\.0 instead of 1\.2\.0/u],
	["has another build number", { build: "1" }, /its build number is 1 instead of 8/u],
	["serves its page on another origin", { config: OTHER_HOST }, /its page has the origin of localhost instead of app\.notes\.acme\.app/u],
	["loads its page from a development host", { config: LIVE_RELOAD }, /The app loads its page from http:\/\/192\.168\.1\.20:5173/u],
];

const ANDROID: typeof EITHER = [
	[
		"asks for a permission that no plugin of the app names",
		{ permissions: ["android.permission.CAMERA"] },
		/it asks for android\.permission\.CAMERA, which neither the declaration nor the manifest of a plugin in package\.json does/u,
	],
	["can be debugged", { debuggable: true }, /it can be debugged: a manifest sets android:debuggable/u],
	["is signed with another key", { signer: CERTIFICATES.other }, /its signer is \S+ instead of \S+, the certificate of upload/u],
	[
		"opens every link of the site as verified",
		{ links: [[{ host: "notes.acme.app", scheme: "https" }]] },
		/its verified links are https:\/\/notes\.acme\.app\/\* instead of https:\/\/notes\.acme\.app\/join\/\*/u,
	],
	[
		"shares the logins of another site",
		{ statements: OTHER_STATEMENTS },
		/its asset_statements entry is \[\{"include":"https:\/\/other\.acme\.app\/[^\n]* instead of \[\{"include":"https:\/\/notes\.acme\.app\/\.well-known\/assetlinks\.json"\}\]/u,
	],
];

const IOS: typeof EITHER = [
	[
		"asks for a permission that is not declared",
		{ explanations: ["NSCameraUsageDescription"] },
		/it asks for NSCameraUsageDescription, which the declaration does not/u,
	],
	[
		"belongs to another team",
		{ signature: { "com.apple.developer.team-identifier": "ZZZZZZ9999" } },
		/its signing team is ZZZZZZ9999 instead of QWERTY6789/u,
	],
	["is signed for development", { signature: { "get-task-allow": true } }, /it is signed for development/u],
	[
		"lost the links of the association",
		{ signature: { "com.apple.developer.associated-domains": [] } },
		/its entitlement com\.apple\.developer\.associated-domains is \[\] instead of \["webcredentials:notes\.acme\.app","applinks:notes\.acme\.app"\]/u,
	],
];

const CHECKED: readonly (readonly [Platform, (typeof EITHER)[number]])[] = [
	...[...EITHER, ...ANDROID].map((each) => ["android", each] as const),
	...[...EITHER, ...IOS].map((each) => ["ios", each] as const),
];

for (const [platform, [what, made, message]] of CHECKED) {
	releases.it(
		`a signed file for ${platform} that ${what} is not uploaded`,
		[builds(what, made)],
		function* ({ playTracks, releases: release, signedFiles, testFlight }) {
			const printed = yield* release(platform);

			expect(printed).toMatch(/^refused: The signed file is not what src\/nativeApp\.ts and the command ask for:/u);
			expect(printed).toMatch(message);
			yield* outcomes([
				["tracks", () => playTracks(), { production: ["1.0.0 3 completed"] }],
				["TestFlight", () => testFlight(), []],
				["signed files", () => signedFiles(), []],
			]);
		},
	);
}

releases.it(
	"a signed file for android that claims the site although the declaration has no association is not uploaded",
	[
		withoutAssociation,
		builds("claims the site", { links: [[{ host: "notes.acme.app", scheme: "https" }, { path: "/join" }]], statements: OTHER_STATEMENTS }),
	],
	function* ({ releases: release, signedFiles }) {
		yield* outcomes([
			[
				"release",
				() => release("android"),
				expect.stringMatching(
					/its verified links are https:\/\/notes\.acme\.app\/join instead of none\n- it has the asset_statements entry \[[^\n]*\], and the declaration has no association/u,
				),
			],
			["signed files", () => signedFiles(), []],
		]);
	},
);

const OWN_PLUGINS = declares("names what the app's own plugins need on iOS", { ios: notes.ios });

releases.it(
	"a signed file for ios that asks for a purpose string besides those the declaration names is not uploaded, and that one alone is named",
	[OWN_PLUGINS, builds("also asks for the location", { explanations: ["NSLocationWhenInUseUsageDescription"] })],
	function* ({ releases: release, signedFiles, testFlight }) {
		const printed = yield* release("ios");

		expect(printed).toMatch(
			/^refused: The signed file is not what src\/nativeApp\.ts and the command ask for:\n- it asks for NSLocationWhenInUseUsageDescription, which the declaration does not\nApp Store Connect released nothing/u,
		);
		yield* outcomes([
			["TestFlight", () => testFlight(), []],
			["signed files", () => signedFiles(), []],
		]);
	},
);

releases.it(
	"a signed file for ios whose entitlement differs from the one that the declaration names is not uploaded",
	[OWN_PLUGINS, builds("lost HealthKit's background delivery", { signature: { "com.apple.developer.healthkit.background-delivery": false } })],
	function* ({ releases: release, testFlight }) {
		yield* outcomes([
			[
				"release",
				() => release("ios"),
				expect.stringMatching(/its entitlement com\.apple\.developer\.healthkit\.background-delivery is false instead of true/u),
			],
			["TestFlight", () => testFlight(), []],
		]);
	},
);

for (const [platform, tool, answer, message] of [
	["android", "jarsigner", { exitCode: 0, stdout: "jar is unsigned.\n" }, /it is not signed/u],
	[
		"ios",
		"altool",
		{ exitCode: 0, stdout: "UPLOAD FAILED with 1 error\nThe bundle is invalid.\n" },
		/The upload failed:\nUPLOAD FAILED with 1 error\nThe bundle is invalid\./u,
	],
] as const) {
	releases.it(
		`${tool} ends as if all went well and says otherwise, and the release believes what it says`,
		[breaks(tool, answer)],
		function* ({ releases: release }) {
			const printed = yield* release(platform);

			expect(printed).toMatch(/^refused: /u);
			expect(printed).toMatch(message);
		},
	);
}
