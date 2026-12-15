import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import {
	draftInPlay,
	inReview,
	pluginWithOwnPermission,
	rejectedInPlay,
	releases,
	savedDuringBuild,
	setTo,
	unknownToPlay,
	waitsInPlay,
	withoutAssociation,
	withoutBuilds,
} from "#test/release/story.ts";

const PUBLIC = { production: ["1.0.0 3 completed"] };
const KEPT = "app.acme.notes-1.2.0-8.aab";

releases.it(
	"a release reaches the testers of Google Play's internal testing, and leaves what the public has as it was",
	[],
	function* ({ openEdits, playTracks, releases: release, signedFiles }) {
		const printed = yield* release("android");

		expect(printed).toContain("page https://app.notes.acme.app, permissions android.permission.INTERNET, android.permission.VIBRATE");
		expect(printed).toContain("Google Play released build 8 (1.2.0) of app.acme.notes to the testers of its internal testing");
		yield* outcomes([
			["tracks", () => playTracks(), { ...PUBLIC, qa: ["1.2.0 (8) 8 completed"] }],
			["signed files", () => signedFiles(), [KEPT]],
			["unfinished drafts in Google Play", () => openEdits(), 0],
		]);
	},
);

releases.it(
	"a dry run makes the signed file, says where it would go, and uploads nothing",
	[],
	function* ({ openEdits, playTracks, releases: release, signedFiles }) {
		const printed = yield* release("android", { dryRun: true });

		expect(printed).toMatch(/android\/releases\/app\.acme\.notes-1\.2\.0-8\.aab\nThis was a dry run, so nothing was uploaded/u);
		expect(printed).toContain("Without --dry-run that file goes to Google Play's internal testing");
		yield* outcomes([
			["tracks", () => playTracks(), PUBLIC],
			["signed files", () => signedFiles(), [KEPT]],
			["unfinished drafts in Google Play", () => openEdits(), 0],
		]);
	},
);

releases.it(
	"a dry run without a Google Play key asks Google Play nothing, makes the signed file and names the checks it skipped, and a release refuses",
	[setTo("PLAY_SERVICE_ACCOUNT_FILE", "")],
	function* ({ releases: release, signedFiles, storeRequests }) {
		yield* outcomes([
			[
				"dry run",
				() => release("android", { dryRun: true }),
				expect.stringMatching(
					/goes to Google Play's internal testing\.\nThis dry run asked Google Play nothing, because PLAY_SERVICE_ACCOUNT_FILE is not set, so it skipped two checks: that Google Play has no build 8 or higher of app\.acme\.notes, and that no release waits in Play Console/u,
				),
			],
			["signed files", () => signedFiles(), [KEPT]],
			["requests to the stores", () => storeRequests(), []],
			[
				"release",
				() => release("android"),
				expect.stringMatching(/^refused: Nothing was built or uploaded[\s\S]*Set the variable PLAY_SERVICE_ACCOUNT_FILE/u),
			],
		]);
	},
);

for (const given of [unknownToPlay, withoutBuilds]) {
	releases.it(
		"an app without a build in Google Play is refused before the build, and a dry run makes the file for the upload by hand",
		[given],
		function* ({ builds, releases: release, signedFiles }) {
			yield* outcomes([
				[
					"release",
					() => release("android"),
					expect.stringMatching(/^refused: [\s\S]*Upload the first build by hand in Play Console[\s\S]*with --dry-run makes the file/u),
				],
				["builds", () => builds(), []],
				[
					"dry run",
					() => release("android", { dryRun: true }),
					expect.stringContaining("Google Play has no build of app.acme.notes yet. Upload the first build by hand"),
				],
				["signed files", () => signedFiles(), [KEPT]],
			]);
		},
	);
}

releases.it(
	"an app that is itself a draft in Google Play gets a draft of the release, and the command says that a person has to roll it out",
	[draftInPlay],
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

releases.it("an app without an association goes out without verified links", [withoutAssociation], function* ({ releases: release }) {
	expect(yield* release("android")).toContain("Google Play released build 8 (1.2.0) of app.acme.notes");
});

releases.it(
	"a permission under the app's own id that a plugin asks for goes out with the release",
	[pluginWithOwnPermission],
	function* ({ releases: release }) {
		expect(yield* release("android")).toMatch(/permissions [^\n]*VIBRATE\n[\s\S]*Google Play released build 8/u);
	},
);

releases.it(
	"after a rejection, when Google Play sends nothing for review by itself, the release says what to do in Play Console first",
	[rejectedInPlay],
	function* ({ openEdits, playTracks, releases: release }) {
		yield* outcomes([
			[
				"release",
				() => release("android"),
				expect.stringMatching(/Send or discard everything under Play Console > Publishing overview first[\s\S]*Google Play released nothing/u),
			],
			["tracks", () => playTracks(), PUBLIC],
			["unfinished drafts in Google Play", () => openEdits(), 0],
		]);
	},
);

for (const [what, state] of [
	["is not sent for review", "NOT_SENT_FOR_REVIEW"],
	["is approved and not published", "APPROVED_NOT_PUBLISHED"],
] as const) {
	releases.it(
		`an earlier internal release that ${what} does not hold back the next one, which takes its place`,
		[draftInPlay, waitsInPlay(what, "qa", state)],
		function* ({ playTracks, releases: release }) {
			yield* outcomes([
				["release", () => release("android"), expect.stringContaining("Google Play has build 8 (1.2.0) of app.acme.notes as a draft")],
				["tracks", () => playTracks(), { ...PUBLIC, qa: ["1.2.0 (8) 8 draft"] }],
			]);
		},
	);
}

releases.it(
	"a release for the public that somebody saves during the build is not taken along",
	[savedDuringBuild],
	function* ({ openEdits, playTracks, releases: release }) {
		yield* outcomes([
			[
				"release",
				() => release("android"),
				expect.stringMatching(/Send 2\.0\.0 on the track production for review or discard it[^\n]*\nGoogle Play released nothing/u),
			],
			["tracks", () => playTracks(), { production: ["2.0.0 7 completed"] }],
			["unfinished drafts in Google Play", () => openEdits(), 0],
		]);
	},
);

releases.it(
	"a release does not take back what Google Play is reviewing, and says that nothing was released",
	[inReview],
	function* ({ openEdits, playTracks, releases: release, reviewRunning }) {
		expect(yield* release("android")).toMatch(/You already have changes in review[\s\S]*Google Play released nothing, so no tester gets build 8/u);

		yield* outcomes([
			["review", () => reviewRunning(), true],
			["tracks", () => playTracks(), PUBLIC],
			["unfinished drafts in Google Play", () => openEdits(), 0],
		]);
	},
);
