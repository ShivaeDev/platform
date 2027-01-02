import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { takesUpdates } from "#test/release/servedUpdates.ts";
import {
	builds,
	draftInPlay,
	inReview,
	onLinux,
	pluginWithOwnPermission,
	rejectedInPlay,
	releases,
	savedDuringBuild,
	setTo,
	unknownToPlay,
	waitsInPlay,
	withoutAssociation,
	withPush,
} from "#test/release/story.ts";

const PUBLIC = { production: ["1.0.0 3 completed"] };
const KEPT = "app.acme.notes-1.2.0-8.aab";

releases.it(
	"a release reaches the testers of Google Play's internal testing, leaves what the public has as it was, and leaves no temporary file and no secret",
	[],
	function* ({ openEdits, playTracks, releases: release, secretsIn, secretsInArguments, secretsInFiles, signedFiles, temporaryFiles }) {
		const printed = yield* release("android");

		expect(printed).toContain("page https://app.notes.acme.app, permissions android.permission.INTERNET, android.permission.VIBRATE");
		expect(printed).toContain("Google Play released build 8 (1.2.0) of app.acme.notes to the testers of its internal testing");
		yield* outcomes([
			["tracks", () => playTracks(), { ...PUBLIC, qa: ["1.2.0 (8) 8 completed"] }],
			["signed files", () => signedFiles(), [KEPT]],
			["unfinished drafts in Google Play", () => openEdits(), 0],
			["temporary files", () => temporaryFiles(), []],
			["secrets in the output", () => secretsIn(printed), []],
			["secrets in arguments", () => secretsInArguments(), []],
			["secrets in files", () => secretsInFiles(), []],
		]);
	},
);

releases.it(
	"a release from Linux signs with the password that 1Password gives, and puts it into no argument and no file",
	[onLinux("gives the password")],
	function* ({ releases: release, secretsIn, secretsInArguments, secretsInFiles }) {
		const printed = yield* release("android");

		expect(printed).toContain("Google Play released build 8 (1.2.0) of app.acme.notes to the testers of its internal testing");
		yield* outcomes([
			["secrets in the output", () => secretsIn(printed), []],
			["secrets in arguments", () => secretsInArguments(), []],
			["secrets in files", () => secretsInFiles(), []],
		]);
	},
);

releases.it(
	"an app with every part goes out with the permissions that a download and a plugin of its own bring, while its host still serves the page of the Capacitor before",
	[
		withPush,
		takesUpdates("was built with Capacitor 8", { capacitor: 8 }),
		pluginWithOwnPermission,
		builds("asks for what a download needs", {
			permissions: [
				"android.permission.ACCESS_NETWORK_STATE",
				"android.permission.FOREGROUND_SERVICE",
				"android.permission.RECEIVE_BOOT_COMPLETED",
				"android.permission.WAKE_LOCK",
			],
		}),
	],
	function* ({ releases: release }) {
		expect(yield* release("android")).toContain("Google Play released build 8 (1.2.0) of app.acme.notes");
	},
);

releases.it(
	"an author without a Google Play key gets the signed file from a dry run, and uploads the first build by hand before a release can start",
	[unknownToPlay, setTo("PLAY_SERVICE_ACCOUNT_FILE", ""), withoutAssociation],
	function* ({ addsAppToPlay, builds: built, playTracks, releases: release, savesPlayKey, signedFiles, storeRequests }) {
		expect(yield* release("android", { dryRun: true })).toMatch(
			/android\/releases\/app\.acme\.notes-1\.2\.0-8\.aab\nThis was a dry run, so nothing was uploaded\. Without --dry-run that file goes to Google Play's internal testing\.\nThis dry run asked Google Play nothing, because PLAY_SERVICE_ACCOUNT_FILE is not set, so it skipped two checks: that Google Play has no build 8 or higher of app\.acme\.notes, and that no release waits in Play Console/u,
		);
		yield* outcomes([
			["signed files", () => signedFiles(), [KEPT]],
			["requests to the stores", () => storeRequests(), []],
			["builds", () => built(), ["gradle"]],
		]);

		yield* savesPlayKey();

		yield* outcomes([
			[
				"release",
				() => release("android"),
				expect.stringMatching(/^refused: [\s\S]*Upload the first build by hand in Play Console[\s\S]*with --dry-run makes the file/u),
			],
			["builds", () => built(), ["gradle"]],
		]);

		yield* addsAppToPlay();

		yield* outcomes([
			[
				"dry run",
				() => release("android", { dryRun: true }),
				expect.stringContaining("Google Play has no build of app.acme.notes yet. Upload the first build by hand"),
			],
			["tracks", () => playTracks(), {}],
		]);
	},
);

releases.it(
	"an app that is itself a draft in Google Play gets a draft that a person rolls out, in place of an earlier one that waits there",
	[draftInPlay, waitsInPlay("is not sent for review", "qa", "NOT_SENT_FOR_REVIEW")],
	function* ({ playTracks, releases: release }) {
		yield* outcomes([
			[
				"release",
				() => release("android"),
				expect.stringMatching(/as a draft, because the app itself is still a draft there\. Roll it out in Play Console/u),
			],
			["tracks", () => playTracks(), { ...PUBLIC, qa: ["1.2.0 (8) 8 draft"] }],
		]);
	},
);

for (const [what, state, message, tracks] of [
	[
		"sends nothing for review by itself after a rejection",
		rejectedInPlay,
		/Send or discard everything under Play Console > Publishing overview first/u,
		PUBLIC,
	],
	["reviews another change of the app", inReview, /You already have changes in review/u, PUBLIC],
	[
		"holds a release for the public that somebody saved during the build",
		savedDuringBuild,
		/Send 2\.0\.0 on the track production for review or discard it/u,
		{ production: ["2.0.0 7 completed"] },
	],
] as const) {
	releases.it(
		`a release changes nothing in Google Play while it ${what}, and says so`,
		[state],
		function* ({ openEdits, playTracks, releases: release, reviewRunning }) {
			const printed = yield* release("android");

			expect(printed).toMatch(message);
			expect(printed).toContain("Google Play released nothing, so no tester gets build 8");
			yield* outcomes([
				["review", () => reviewRunning(), state === inReview],
				["tracks", () => playTracks(), tracks],
				["unfinished drafts in Google Play", () => openEdits(), 0],
			]);
		},
	);
}
