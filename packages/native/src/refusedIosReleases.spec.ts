import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notes } from "#test/notes.ts";
import {
	declares,
	keychainWithout,
	keyWithoutAdmin,
	releases,
	setTo,
	toolVersion,
	unknownToApple,
	withoutAssociation,
	withoutTool,
} from "#test/release/story.ts";

type Refusal = readonly [what: string, given: Parameters<typeof releases.it>[1][number], message: RegExp];

const REFUSALS: readonly Refusal[] = [
	["a missing App Store Connect key id", setTo("APPLE_API_KEY_ID", ""), /Set the variable APPLE_API_KEY_ID to the ID of a team key/u],
	["a missing issuer", setTo("APPLE_API_ISSUER_ID", ""), /Set the variable APPLE_API_ISSUER_ID to the Issuer ID/u],
	[
		"a missing App Store Connect key, with the place it is looked for",
		withoutTool("home/.appstoreconnect/private_keys/AuthKey_KEY1234567.p8"),
		/There is no App Store Connect API key at \S+AuthKey_KEY1234567\.p8/u,
	],
	[
		"another team than the declared one",
		setTo("APPLE_TEAM_ID", "ZZZZZZ9999"),
		/Unset APPLE_TEAM_ID or correct it; it is ZZZZZZ9999, and src\/nativeApp\.ts declares the team QWERTY6789/u,
	],
	["no team at all", withoutAssociation, /Set the variable APPLE_TEAM_ID to your ten-character team id/u],
	[
		"a Keychain without the team's distribution certificate",
		keychainWithout("certificate"),
		/Create an Apple Distribution certificate[^\n]*none for team QWERTY6789/u,
	],
	["a missing Xcode", withoutTool("bin/xcodebuild"), /Install Xcode 26 or newer/u],
	[
		"an Xcode that is too old for the store",
		toolVersion("xcode", "16.4"),
		/Update Xcode to 26 or newer; App Store Connect takes no app built with 16\.4/u,
	],
	[
		"an issuer that App Store Connect does not know",
		setTo("APPLE_API_ISSUER_ID", "11111111-0000-4000-8000-000000000000"),
		/Check APPLE_API_KEY_ID, APPLE_API_ISSUER_ID and the key file\. App Store Connect answered 401/u,
	],
	[
		"a key that may not read builds, with the access it needs",
		keyWithoutAdmin,
		/Use a team key with Admin access[^\n]*App Store Connect answered 403/u,
	],
	[
		"an app that App Store Connect does not have",
		unknownToApple,
		/Create the app in App Store Connect > Apps > New App with the bundle id app\.acme\.notes/u,
	],
];

for (const [what, given, message] of REFUSALS) {
	releases.it(`a release for ios refuses ${what}, and builds nothing`, [given], function* ({ builds, releases: release }) {
		const printed = yield* release("ios");

		expect(printed).toMatch(/^refused: Nothing was built or uploaded\. Before this release can start:/u);
		expect(printed).toMatch(message);
		expect(yield* builds()).toStrictEqual([]);
	});
}

releases.it(
	"Xcode 27.0, which cannot compile the tab bar, is refused for an app with that part alone",
	[toolVersion("xcode", "27.0"), declares("has the tabBar part", { parts: { tabBar: notes.parts.tabBar } })],
	function* ({ builds, releases: release }) {
		yield* outcomes([
			["release", () => release("ios"), expect.stringMatching(/Update Xcode to 27\.1 or newer; 27\.0 cannot compile the plugin of the tabBar part/u)],
			["builds", () => builds(), []],
		]);
	},
);
