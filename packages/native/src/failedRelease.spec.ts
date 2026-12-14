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

const FAILURES = [
	["android", "gradle", { stderr: "Execution failed for task ':app:compileReleaseJavaWithJavac'.\n" }, "compileReleaseJavaWithJavac", CERTAIN],
	["android", "POST bundles", 503, "Google Play answered 503", CERTAIN],
	["android", "POST commit", 403, "Google Play answered 403", CERTAIN],
	["android", "POST commit", 503, "Google Play answered 503", UNKNOWN],
	["ios", "archive", { stderr: "error: no such module 'Capacitor'\n" }, "error: no such module 'Capacitor'", CERTAIN_IOS],
	[
		"ios",
		"-exportArchive",
		{ stderr: "error: exportArchive No profiles for 'app.acme.notes' were found\n" },
		"No profiles for 'app.acme.notes'",
		CERTAIN_IOS,
	],
	["ios", "altool", { stderr: "The network connection was lost.\n" }, "The network connection was lost.", UNKNOWN_IOS],
] as const;

for (const [platform, name, answer, cause, next] of FAILURES) {
	releases.it(
		`when ${name} fails${typeof answer === "number" ? ` with ${answer}` : ""}, the release shows the cause, says what the store may have, and leaves no temporary file`,
		[breaks(name, answer)],
		function* ({ openEdits, playTracks, releases: release, temporaryFiles }) {
			const printed = yield* release(platform);

			expect(printed).toMatch(/^refused: /u);
			expect(printed).toContain(cause);
			expect(printed.endsWith(next)).toBe(true);
			yield* outcomes([
				["tracks", () => playTracks(), PUBLIC],
				["unfinished drafts in Google Play", () => openEdits(), 0],
				["temporary files", () => temporaryFiles(), []],
			]);
		},
	);
}

const INTERRUPTIONS = [
	["android", "gradle", CERTAIN, PUBLIC],
	["android", "POST bundles", CERTAIN, PUBLIC],
	["android", "POST commit", UNKNOWN, { ...PUBLIC, qa: ["1.2.0 (8) 8 completed"] }],
	["ios", "archive", CERTAIN_IOS, PUBLIC],
	["ios", "-exportArchive", CERTAIN_IOS, PUBLIC],
	["ios", "altool", UNKNOWN_IOS, PUBLIC],
] as const;

for (const [platform, name, next, tracks] of INTERRUPTIONS) {
	releases.it(
		`a release for ${platform} interrupted during ${name} says what the store may have, and leaves no temporary file`,
		[neverAnswers(name)],
		function* ({ interruptsRelease, openEdits, playTracks, temporaryFiles }) {
			expect(yield* interruptsRelease(platform)).toBe(`refused: Interrupted. ${next}`);

			yield* outcomes([
				["tracks", () => playTracks(), tracks],
				["unfinished drafts in Google Play", () => openEdits(), 0],
				["temporary files", () => temporaryFiles(), []],
			]);
		},
	);
}

releases.it(
	"running the command again after a release that Google Play took without an answer stops at once",
	[neverAnswers("POST commit")],
	function* ({ interruptsRelease, releases: release }) {
		yield* interruptsRelease("android");

		expect(yield* release("android")).toContain("Choose --build 9 or higher; Google Play already has build 8");
	},
);

// Lines of Gradle and of Swift's compiler with the characters that also begin a web address.
for (const [platform, name, stderr] of [
	["android", "gradle", "See https://docs.gradle.org/userguide/gradle_daemon.html#sec:jvm for more.\nP.java:4: error: incompatible types\n"],
	["ios", "archive", "#if canImport(UIKit)\nvalue of optional type 'String?' is unused\nP.java:4: error: incompatible types\n"],
] as const) {
	releases.it(
		`a web address or a question mark in what ${name} prints hides nothing of the lines below`,
		[breaks(name, { stderr })],
		function* ({ releases: release }) {
			expect(yield* release(platform)).toContain("\nP.java:4: error: incompatible types\n");
		},
	);
}

// What a tool may print of the secrets it can read. The release shows the last 60 lines, which here begin in the middle of the key.
const TALKATIVE = {
	altool: `Authorization: Bearer ${PLAY_KEY.token}\n${APPLE_KEY.pair.privateKey}${"retrying\n".repeat(55)}the cause\n`,
	gradle: `keystore opened with ${KEYSTORE_PASSWORD}\nthe cause\n`,
};

for (const [platform, name] of [
	["android", "gradle"],
	["ios", "altool"],
] as const) {
	releases.it(
		`no secret is shown when ${name} prints it before it fails`,
		[breaks(name, { stderr: TALKATIVE[name] })],
		function* ({ releases: release, secretsIn }) {
			const printed = yield* release(platform);

			expect(printed).toContain("the cause");
			expect(yield* secretsIn(printed)).toStrictEqual([]);
		},
	);
}

for (const platform of ["android", "ios"] as const) {
	releases.it(
		`a finished release for ${platform} leaves no temporary file, and no secret in its output, in an argument or in a file`,
		[],
		function* ({ releases: release, secretsIn, secretsInArguments, secretsInFiles, temporaryFiles }) {
			const printed = yield* release(platform);

			yield* outcomes([
				["temporary files", () => temporaryFiles(), []],
				["output", () => secretsIn(printed), []],
				["arguments", () => secretsInArguments(), []],
				["files", () => secretsInFiles(), []],
			]);
		},
	);
}
