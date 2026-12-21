import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import type { Platform } from "#projects/platform.ts";
import { builds, keyInside, releases, setTo, withPush } from "#test/release/story.ts";

for (const platform of ["android", "ios"] as const) {
	releases.it(`an app with the push part is released for ${platform}`, [withPush], function* ({ releases: release, signedFiles }) {
		expect(yield* release(platform)).toMatch(/^Checking everything/u);

		yield* outcomes([["signed files", () => signedFiles(), [`app.acme.notes-1.2.0-8.${platform === "ios" ? "ipa" : "aab"}`]]]);
	});
}

const REFUSED: readonly (readonly [Platform, string, Parameters<typeof builds>[1], RegExp])[] = [
	["ios", "has no extension", { extension: false }, /it has no extension Push/u],
	[
		"ios",
		"has an extension with another version",
		{ extension: { properties: { "CFBundleShortVersionString": "1.0" } } },
		/of its extension Push, its version is 1\.0 instead of 1\.2\.0/u,
	],
	[
		"ios",
		"has an extension with another build number",
		{ extension: { properties: { "CFBundleVersion": "1" } } },
		/of its extension Push, its build number is 1 instead of 8/u,
	],
	[
		"ios",
		"has an extension that cannot read the key",
		{ extension: { signature: { "keychain-access-groups": ["QWERTY6789.app.acme.notes"] } } },
		/of its extension Push, its entitlement keychain-access-groups is \["QWERTY6789\.app\.acme\.notes"\] instead of \["QWERTY6789\.app\.acme\.notes\.push"\]/u,
	],
	[
		"ios",
		"gets its notifications from Apple's test service",
		{ signature: { "aps-environment": "development" } },
		/its entitlement aps-environment is development instead of production/u,
	],
	["ios", "may get no notifications", { signature: { "aps-environment": undefined } }, /its entitlement aps-environment is missing|aps-environment/u],
	["android", "lost the class that opens messages", { losesClass: "app.acme.notes.PushService" }, /it has no app\.acme\.notes\.PushService/u],
	[
		"android",
		"has the plugin's own service, which shows nothing",
		{ addsClass: "com.capacitorjs.plugins.pushnotifications.MessagingService" },
		/it still has com\.capacitorjs\.plugins\.pushnotifications\.MessagingService/u,
	],
	[
		"android",
		"belongs to another Firebase app",
		{ googleAppId: "1:999:android:9" },
		/its google_app_id is 1:999:android:9 instead of 1:000000000000:android/u,
	],
];

for (const [platform, what, made, message] of REFUSED) {
	releases.it(
		`a signed file for ${platform} that ${what} is not uploaded`,
		[withPush, builds(what, made)],
		function* ({ releases: release, signedFiles }) {
			const printed = yield* release(platform);

			expect(printed).toMatch(/^refused: The signed file is not what src\/nativeApp\.ts and the command ask for:/u);
			expect(printed).toMatch(message);
			expect(yield* signedFiles()).toStrictEqual([]);
		},
	);
}

for (const [what, given, message] of [
	["are not named", setTo("GOOGLE_SERVICES_FILE", ""), /set the variable GOOGLE_SERVICES_FILE/u],
	["lie in the repository", keyInside("GOOGLE_SERVICES_FILE"), /Move google-services\.json out of the repository/u],
] as const) {
	releases.it(
		`a release stops before it builds when Firebase's settings ${what}`,
		[withPush, given],
		function* ({ builds: built, releases: release }) {
			yield* outcomes([
				["release", () => release("android"), expect.stringMatching(message)],
				["builds", () => built(), []],
			]);
		},
	);
}
