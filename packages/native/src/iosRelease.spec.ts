import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notes } from "#test/notes.ts";
import { declares, olderCertificateName, releases, setTo, withoutAssociation } from "#test/release/story.ts";
import { TEAM } from "#test/release/World.ts";

const KEPT = "app.acme.notes-1.2.0-8.ipa";

releases.it("a release uploads the app signed for the App Store to TestFlight", [], function* ({ releases: release, signedFiles, testFlight }) {
	const printed = yield* release("ios");

	expect(printed).toContain("page capacitor://app.notes.acme.app, no permissions");
	expect(printed).toMatch(/App Store Connect took build 8 \(1\.2\.0\) of app\.acme\.notes\. It appears in App Store Connect > TestFlight/u);
	yield* outcomes([
		["TestFlight", () => testFlight(), ["the signed file"]],
		["signed files", () => signedFiles(), [KEPT]],
	]);
});

releases.it(
	"a release uploads an app with the purpose strings and entitlements that the declaration names for the app's own plugins",
	[declares("names what the app's own plugins need on iOS", { ios: notes.ios })],
	function* ({ releases: release, testFlight }) {
		yield* outcomes([
			[
				"release",
				() => release("ios"),
				expect.stringContaining(
					"permissions NSCameraUsageDescription, NSHealthShareUsageDescription, NSHealthUpdateUsageDescription, NSMicrophoneUsageDescription",
				),
			],
			["TestFlight", () => testFlight(), ["the signed file"]],
		]);
	},
);

releases.it(
	"a dry run makes the signed file, says where it would go, and uploads nothing",
	[],
	function* ({ releases: release, signedFiles, testFlight }) {
		expect(yield* release("ios", { dryRun: true })).toMatch(
			/ios\/releases\/app\.acme\.notes-1\.2\.0-8\.ipa\nThis was a dry run, so nothing was uploaded\. Without --dry-run that file goes to TestFlight/u,
		);

		yield* outcomes([
			["TestFlight", () => testFlight(), []],
			["signed files", () => signedFiles(), [KEPT]],
		]);
	},
);

releases.it(
	"an app without an association is signed by the team that APPLE_TEAM_ID names",
	[withoutAssociation, setTo("APPLE_TEAM_ID", TEAM)],
	function* ({ releases: release, testFlight }) {
		yield* outcomes([
			["release", () => release("ios"), expect.stringContaining("App Store Connect took build 8")],
			["TestFlight", () => testFlight(), ["the signed file"]],
		]);
	},
);

releases.it(
	"a certificate with the name Apple used before, iPhone Distribution, signs the app too",
	[olderCertificateName],
	function* ({ releases: release }) {
		expect(yield* release("ios")).toContain("App Store Connect took build 8");
	},
);
