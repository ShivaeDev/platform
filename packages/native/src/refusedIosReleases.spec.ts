import { expect } from "vitest";
import { notes } from "#test/notes.ts";
import {
	declares,
	keychainWithout,
	keyWithoutAdmin,
	releases,
	setTo,
	toolVersion,
	unknownToApple,
	withoutAppleKeyFile,
	withoutAssociation,
	withoutTool,
} from "#test/release/story.ts";

const HEADING = "refused: Nothing was built or uploaded. Before this release can start:";

type Refusal = readonly [what: string, givens: Parameters<typeof releases.it>[1], problems: readonly unknown[]];

// Each release has one problem for every check that does not wait for another one.
const REFUSALS: readonly Refusal[] = [
	[
		"a Mac on which nothing is set up yet",
		[setTo("APPLE_API_KEY_ID", ""), setTo("APPLE_API_ISSUER_ID", ""), keychainWithout("certificate"), withoutTool("xcodebuild")],
		[
			expect.stringMatching(/Set the variable APPLE_API_KEY_ID to the ID of a team key/u),
			expect.stringMatching(/Set the variable APPLE_API_ISSUER_ID to the Issuer ID/u),
			expect.stringMatching(/Create an Apple Distribution certificate[^\n]*none for team QWERTY6789/u),
			expect.stringMatching(/Install Xcode 26 or newer/u),
		],
	],
	[
		"a key that is not where Apple's tools look for it, no team and an Xcode that is too old for the store",
		[withoutAppleKeyFile, withoutAssociation, toolVersion("xcode", "16.4")],
		[
			expect.stringMatching(/There is no App Store Connect API key at \S+AuthKey_KEY1234567\.p8/u),
			expect.stringMatching(/Set the variable APPLE_TEAM_ID to your ten-character team id/u),
			expect.stringMatching(/Update Xcode to 26 or newer; App Store Connect takes no app built with 16\.4/u),
		],
	],
	[
		"an issuer that App Store Connect does not know and the one Xcode that cannot compile the tab bar",
		[
			setTo("APPLE_API_ISSUER_ID", "11111111-0000-4000-8000-000000000000"),
			toolVersion("xcode", "27.0"),
			declares("has the tabBar part", { parts: { tabBar: notes.parts.tabBar } }),
		],
		[
			expect.stringMatching(/Check APPLE_API_KEY_ID, APPLE_API_ISSUER_ID and the key file\. App Store Connect answered 401/u),
			expect.stringMatching(/Update Xcode to 27\.1 or newer; 27\.0 cannot compile the plugin of the tabBar part/u),
		],
	],
	[
		"a key that may not read builds",
		[keyWithoutAdmin],
		[expect.stringMatching(/Use a team key with Admin access[^\n]*App Store Connect answered 403/u)],
	],
];

for (const [what, givens, problems] of REFUSALS) {
	releases.it(
		`a release for iOS refuses ${what}, says at once what to do about each, and builds nothing`,
		givens,
		function* ({ builds, releases: release }) {
			const printed = yield* release("ios");

			expect(printed.split("\n")).toStrictEqual([HEADING, ...problems]);
			expect(yield* builds()).toStrictEqual([]);
		},
	);
}

releases.it(
	"a shell learns that a release was refused, here of an app that App Store Connect does not have",
	[unknownToApple],
	function* ({ releasesFromShell }) {
		expect(yield* releasesFromShell("ios")).toBe(
			`${HEADING}\n- Create the app in App Store Connect > Apps > New App with the bundle id app.acme.notes; it has none`,
		);
	},
);

releases.it(
	"a release for iOS refuses a project that sync --host made and a build number that App Store Connect has, and goes out once both are put right",
	[],
	function* ({ builds, releases: release, runs }) {
		yield* runs("sync", "ios", "--host", "http://localhost:3000");

		const printed = yield* release("ios", { build: 7 });

		expect(printed.split("\n")).toStrictEqual([
			HEADING,
			expect.stringContaining(
				"Run shivaedev-native sync ios; the project was made for development. The app talks to http://localhost:3000 and is for development only.",
			),
			expect.stringContaining("Choose --build 8 or higher; App Store Connect already has build 7"),
		]);
		expect(yield* builds()).toStrictEqual([]);

		yield* runs("sync", "ios");

		expect(yield* release("ios")).toContain("App Store Connect took build 8 (1.2.0) of app.acme.notes");
	},
);
