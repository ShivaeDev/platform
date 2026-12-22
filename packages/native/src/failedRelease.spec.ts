import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { breaks, neverAnswers, releases } from "#test/release/story.ts";
import { APPLE_KEY, KEYSTORE_PASSWORD, PLAY_KEY } from "#test/release/World.ts";

const PUBLIC = { production: ["1.0.0 3 completed"] };

const CERTAIN = "Google Play released nothing, so no tester gets build 8 (1.2.0) of app.acme.notes. Run the command again once the cause is gone.";
const CERTAIN_IOS = CERTAIN.replace("Google Play", "App Store Connect");

const UNKNOWN =
	"Google Play may have received build 8 (1.2.0) of app.acme.notes. Wait half an hour and run the same command again: it stops at once if Google Play has the build, and releases it if not.";
const UNKNOWN_IOS = UNKNOWN.replaceAll("Google Play", "App Store Connect");

// Gradle and Swift's compiler print characters that also begin a web address, and either tool may print a secret it can read. A release
// shows the last 60 lines, which for altool begin in the middle of the key.
const FAILURES = [
	[
		"android",
		"gradle",
		{
			stderr: `See https://docs.gradle.org/userguide/gradle_daemon.html#sec:jvm for more.\nkeystore opened with ${KEYSTORE_PASSWORD}\nP.java:4: error: incompatible types\n`,
		},
		"\nP.java:4: error: incompatible types\n",
		CERTAIN,
	],
	["android", "POST bundles", 503, "Google Play answered 503", CERTAIN],
	["android", "POST commit", 503, "Google Play answered 503", UNKNOWN],
	[
		"ios",
		"-exportArchive",
		{
			stderr: "#if canImport(UIKit)\nvalue of optional type 'String?' is unused\nerror: exportArchive No profiles for 'app.acme.notes' were found\n",
		},
		"\nerror: exportArchive No profiles for 'app.acme.notes' were found\n",
		CERTAIN_IOS,
	],
	[
		"ios",
		"altool",
		{
			stderr: `Authorization: Bearer ${PLAY_KEY.token}\n${APPLE_KEY.pair.privateKey}${"retrying\n".repeat(55)}The network connection was lost.\n`,
		},
		"\nThe network connection was lost.\n",
		UNKNOWN_IOS,
	],
	[
		"ios",
		"altool",
		{ exitCode: 0, stdout: "UPLOAD FAILED with 1 error\nThe bundle is invalid.\n" },
		"\nUPLOAD FAILED with 1 error\nThe bundle is invalid.\n",
		UNKNOWN_IOS,
	],
] as const;

for (const [platform, name, answer, cause, next] of FAILURES) {
	releases.it(
		`when ${name} fails, the release shows ${cause.trim().split("\n")[0]}, says what the store may have, and leaves no secret and no temporary file`,
		[breaks(name, answer)],
		function* ({ openEdits, playTracks, releases: release, secretsIn, temporaryFiles }) {
			const printed = yield* release(platform);

			expect(printed).toMatch(/^refused: /u);
			expect(printed).toContain(cause);
			expect(printed.endsWith(next)).toBe(true);
			yield* outcomes([
				["tracks", () => playTracks(), PUBLIC],
				["unfinished drafts in Google Play", () => openEdits(), 0],
				["secrets in the output", () => secretsIn(printed), []],
				["temporary files", () => temporaryFiles(), []],
			]);
		},
	);
}

releases.it(
	"Ctrl-C in a shell stops the release and what it runs, says that App Store Connect has nothing, and leaves no temporary file",
	[neverAnswers("-exportArchive")],
	function* ({ releasesFromShell, temporaryFiles, testFlight }) {
		expect(yield* releasesFromShell("ios")).toBe(`refused: Interrupted. ${CERTAIN_IOS}`);

		yield* outcomes([
			["TestFlight", () => testFlight(), []],
			["temporary files", () => temporaryFiles(), []],
		]);
	},
);

releases.it(
	"a release interrupted before Google Play answers its last request says that Google Play may have the build, and stops at once when run again",
	[neverAnswers("POST commit")],
	function* ({ interruptsRelease, releases: release }) {
		yield* outcomes([
			["interrupted", () => interruptsRelease("android"), `refused: Interrupted. ${UNKNOWN}`],
			["run again", () => release("android"), expect.stringContaining("Choose --build 9 or higher; Google Play already has build 8")],
		]);
	},
);
