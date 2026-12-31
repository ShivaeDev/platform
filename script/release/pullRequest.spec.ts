import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { changeset, releasePullRequest } from "#release/test-support/pullRequest.ts";
import { driftedStarter, onNpm, RELEASED_SKILL, requirements } from "#release/test-support/traits.ts";

const DRAFT = changeset("platform", "patch", "### Fixed\n\n- Keep a saved draft.");
const STARTER = "examples/starter";
const PLATFORM_NOTES = "packages/platform/CHANGELOG.md";

releasePullRequest.it(
	"a push to main opens one pull request with the applied release, and a rerun after midnight leaves both alone",
	[],
	function* ({ check, closes, dayPasses, gitHub, main, onRelease, pushMain, release, releaseFiles, run }) {
		yield* pushMain(".changeset/draft.md", DRAFT);

		expect(yield* run()).toBe("updated");

		const standing = yield* release();
		const base = yield* main();
		const body = expect.stringContaining("| @shivaedev/create-app | 0.9.0 | 0.9.1 | patch |\n| @shivaedev/platform | 0.15.0 | 0.15.1 | patch |");
		yield* outcomes([
			["release commit", standing, expect.stringMatching(` on ${base}$`)],
			["platform notes", () => onRelease(PLATFORM_NOTES), expect.stringContaining("## 0.15.1 - 2026-10-17\n\n### Fixed\n\n- Keep a saved draft.")],
			["starter pins", () => onRelease("examples/starter/published-versions.json"), expect.stringContaining('"@shivaedev/platform": "0.15.1"')],
			["files of the release", releaseFiles, expect.not.stringContaining("draft.md")],
			["check", () => check(), "valid"],
			["pull request", gitHub, { body, created: 1, open: true, title: "Release @shivaedev/platform 0.15.1 and 1 more package" }],
			// The squash commit message is built from the body, and GitHub caps it.
			["pull request without notes", gitHub, { body: expect.not.stringContaining("Keep a saved draft.") }],
		]);

		yield* dayPasses();
		yield* outcomes([
			["rerun", run, "unchanged"],
			["pull request", gitHub, { writes: 1 }],
			["release commit", release, standing],
		]);

		yield* closes();
		yield* outcomes([
			["rerun without a pull request", run, "unchanged"],
			["pull request", gitHub, { body, created: 2, open: true }],
			["release commit", release, standing],
		]);
	},
);

releasePullRequest.it(
	"every push regenerates a release that waits for approval, on the same pull request, until nothing is pending",
	[],
	function* ({ check, gitHub, onRelease, pushMain, run, setCiRun }) {
		yield* pushMain(".changeset/draft.md", DRAFT);
		yield* run();
		yield* setCiRun("completed", "action_required");

		yield* pushMain("packages/platform/index.js", "export const ready = true;\n");
		yield* outcomes([
			["a fix without a changeset", run, "updated"],
			["released source", () => onRelease("packages/platform/index.js"), "export const ready = true;"],
		]);

		yield* pushMain(".changeset/naming.md", changeset("create-app", "minor", "### Added\n\n- Choose an app name."));
		yield* outcomes([
			["another changeset", run, "updated"],
			["pull request", gitHub, { body: expect.stringContaining("| @shivaedev/create-app | 0.9.0 | 0.10.0 | minor |"), created: 1 }],
			["check", () => check(), "valid"],
		]);

		yield* pushMain(".changeset/draft.md", DRAFT.replace("Keep a saved draft.", "Restore the latest draft."));
		yield* outcomes([
			["an edited changeset", run, "updated"],
			["platform notes", () => onRelease(PLATFORM_NOTES), expect.stringContaining("- Restore the latest draft.")],
		]);

		yield* pushMain(".changeset/naming.md", undefined);
		yield* outcomes([
			["a withdrawn changeset", run, "updated"],
			["create-app notes", () => onRelease("packages/create-app/CHANGELOG.md"), expect.not.stringContaining("Choose an app name.")],
		]);

		yield* pushMain(".changeset/draft.md", undefined);
		yield* outcomes([
			["the last changeset withdrawn", run, "empty"],
			["pull request", gitHub, { created: 1, open: false }],
		]);
	},
);

releasePullRequest.it(
	"a release whose CI runs survives unrelated pushes, and regenerates for a newer changeset of a package it releases or for a conflict",
	[],
	function* ({ gitHub, onRelease, pushMain, release, run, setCiRun }) {
		yield* pushMain(".changeset/draft.md", DRAFT);
		yield* run();
		yield* setCiRun("in_progress");
		const approved = yield* release();

		yield* pushMain("README.md", "Unrelated main push.\n");
		yield* outcomes([
			["an unrelated push", run, "held: approved CI in_progress"],
			["release commit", release, approved],
			["pull request", gitHub, { writes: 1 }],
		]);

		yield* pushMain(".changeset/later.md", changeset("platform", "minor", "### Added\n\n- Use the later feature."));
		yield* outcomes([
			["a newer changeset", run, "updated"],
			[
				"platform notes",
				() => onRelease(PLATFORM_NOTES),
				expect.stringContaining("### Added\n\n- Use the later feature.\n\n### Fixed\n\n- Keep a saved"),
			],
			["the same pull request, for a new approval", run, "unchanged"],
		]);

		yield* setCiRun("completed", "success");
		yield* pushMain(".changeset/draft.md", DRAFT.replace("Keep a saved draft.", "Restore the latest draft."));
		yield* outcomes([
			["a conflict", run, "updated"],
			["platform notes", () => onRelease(PLATFORM_NOTES), expect.stringContaining("- Restore the latest draft.")],
			["pull request", gitHub, { created: 1, open: true }],
		]);
	},
);

releasePullRequest.it(
	"a release that left the merge queue takes main's changes with the next push, and holds again once its new CI succeeded",
	[],
	function* ({ onRelease, pushMain, queue, removeFromQueue, run, setCiRun }) {
		yield* pushMain(".changeset/draft.md", DRAFT);
		yield* run();
		yield* setCiRun("completed", "success");
		yield* queue();
		yield* pushMain("README.md", "A change that the queued release misses.\n");
		expect(yield* run()).toBe("held: merge queue");

		yield* removeFromQueue();
		yield* outcomes([
			["removed from the queue", run, "updated"],
			["released main change", () => onRelease("README.md"), "A change that the queued release misses."],
		]);

		yield* setCiRun("completed", "success");
		expect(yield* run()).toBe("held: CI succeeded");
	},
);

releasePullRequest.it("an unreadable GitHub fails the run before it touches the release", [], function* ({ gitHub, gitHubFails, pushMain, run }) {
	yield* pushMain(".changeset/draft.md", DRAFT);
	yield* gitHubFails();

	yield* outcomes([
		["run", run, expect.stringMatching(/^failed: .*503/u)],
		["pull request", gitHub, { created: 0, writes: 0 }],
	]);
});

releasePullRequest.it(
	"a catalog bump releases exactly the packages on npm that publish the old requirement",
	[onNpm],
	function* ({ check, gitHub, onRelease, pushMain, run }) {
		expect(yield* run()).toBe("empty");

		yield* pushMain("pnpm-workspace.yaml", requirements("4.1.1"));

		yield* outcomes([
			["run", run, "updated"],
			[
				"pull request",
				gitHub,
				{
					body: expect.stringContaining(
						"| --- | --- | --- | --- |\n| @shivaedev/form | 0.1.0 | 0.1.1 | patch |\n| @shivaedev/server | 0.1.0 | 0.1.1 | patch |\n| @shivaedev/testing | 0.1.0 | 0.1.1 | patch |\n\n",
					),
				},
			],
			["form notes", () => onRelease("packages/form/CHANGELOG.md"), expect.stringContaining("- Align published dependency requirements")],
			["check", () => check(), "valid"],
			["rerun", run, "unchanged"],
		]);
	},
);

releasePullRequest.it(
	"a change to a package's code is released without a changeset, while its tests are not, and an approved release leaves later ones for the next",
	[onNpm],
	function* ({ check, gitHub, onRelease, pushMain, release, run, setCiRun }) {
		yield* pushMain("packages/errors/src/taxonomy.spec.ts", "// A story\n");
		expect(yield* run()).toBe("empty");

		yield* pushMain("packages/errors/src/taxonomy.ts", "export const moved = true;\n");
		yield* outcomes([
			["run", run, "updated"],
			["pull request", gitHub, { body: expect.stringContaining("| @shivaedev/errors | 0.1.0 | 0.1.1 | patch |") }],
			["errors notes", () => onRelease("packages/errors/CHANGELOG.md"), expect.stringContaining("- Publish internal changes")],
			["check", () => check(), "valid"],
			["rerun", run, "unchanged"],
		]);

		yield* setCiRun("in_progress");
		const approved = yield* release();
		yield* pushMain("packages/icons/src/arrow.ts", "export const arrow = true;\n");
		yield* outcomes([
			["a later change", run, "held: approved CI in_progress"],
			["release commit", release, approved],
		]);
	},
);

releasePullRequest.it(
	"the check names every way the starter differs from main, and the release aligns them all",
	[driftedStarter],
	function* ({ check, onRelease, pushMain, run }) {
		expect(yield* check()).toBe(
			[
				"failed: The starter differs from the workspace. Align each line by hand, or run pnpm releases apply to prepare a release:",
				`${STARTER}/published-versions.json: @shivaedev/platform is pinned to 0.14.0, but the workspace publishes 0.15.0.`,
				`${STARTER}/package.json: packageManager pins pnpm 12.8.1, but the root package.json pins 12.13.0.`,
				`${STARTER}/pnpm-workspace.copy.yaml: catalog entry lucide-react pins 1.55.0, but the root pnpm-workspace.yaml pins 1.57.0.`,
				`${STARTER}/pnpm-workspace.copy.yaml: catalog entry @types/node pins 24.19.1, but the root pnpm-workspace.yaml pins 24.19.2.`,
				`${STARTER}: The shared skills are out of sync:`,
				"- The skills were synced from @shivaedev/skills 0.9.0, but 0.9.1 is installed.",
				"Run `shivaedev-skills sync` and commit the result.",
			].join("\n"),
		);

		yield* pushMain(".changeset/draft.md", DRAFT);
		yield* pushMain(".changeset/skills.md", changeset("skills", "patch", "### Changed\n\n- Change story-testing."));
		yield* outcomes([
			["run", run, "updated"],
			["check", () => check(), "valid"],
			["starter skill", () => onRelease(`${STARTER}/.agents/skills/story-testing/SKILL.md`), RELEASED_SKILL],
			["starter catalog", () => onRelease(`${STARTER}/pnpm-workspace.copy.yaml`), expect.stringContaining('"@types/node": 24.19.2 # Node types')],
		]);
	},
);

releasePullRequest.it("the check refuses a pinned package whose dependency has no pin", [], function* ({ check, pushMain }) {
	yield* pushMain(
		"packages/platform/package.json",
		'{"name":"@shivaedev/platform","version":"0.15.0","peerDependencies":{"@shivaedev/create-app":"workspace:*"}}\n',
	);
	expect(yield* check()).toContain("published-versions.json: @shivaedev/platform depends on @shivaedev/create-app, which has no pin.");
});
