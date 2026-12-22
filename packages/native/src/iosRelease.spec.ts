import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notes } from "#test/notes.ts";
import { takesUpdates } from "#test/release/servedUpdates.ts";
import { declares, olderCertificateName, releases, setTo, withoutAssociation, withPush } from "#test/release/story.ts";
import { TEAM } from "#test/release/World.ts";

const KEPT = "app.acme.notes-1.2.0-8.ipa";

releases.it(
	"a release from a shell uploads the app signed for the App Store to TestFlight, and leaves no temporary file and no secret",
	[],
	function* ({ releasesFromShell, secretsIn, secretsInArguments, secretsInFiles, signedFiles, temporaryFiles, testFlight }) {
		const printed = yield* releasesFromShell("ios");

		expect(printed).toContain("page capacitor://app.notes.acme.app, no permissions");
		expect(printed).toMatch(/App Store Connect took build 8 \(1\.2\.0\) of app\.acme\.notes\. It appears in App Store Connect > TestFlight/u);
		yield* outcomes([
			["TestFlight", () => testFlight(), ["the signed file"]],
			["signed files", () => signedFiles(), [KEPT]],
			["temporary files", () => temporaryFiles(), []],
			["secrets in the output", () => secretsIn(printed), []],
			["secrets in arguments", () => secretsInArguments(), []],
			["secrets in files", () => secretsInFiles(), []],
		]);
	},
);

releases.it(
	"an app with every part goes out with the questions that the declaration names for its own plugins",
	[declares("names what the app's own plugins need on iOS", { ios: notes.ios }), withPush, takesUpdates("it takes")],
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
	"a dry run of an app without an association signs with the team that APPLE_TEAM_ID names, also by a certificate with the older name, and uploads nothing",
	[withoutAssociation, setTo("APPLE_TEAM_ID", TEAM), olderCertificateName],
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
