import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { releasePullRequest } from "#release/test-support/pullRequest.ts";

const PENDING = '---\n"@shivaedev/platform": patch\n---\n\n### Fixed\n\n- Keep a saved draft.\n';
const LATER = PENDING.replace("Keep a saved draft.", "Restore the latest draft.");
const NOTES = "origin/release/next:packages/platform/CHANGELOG.md";

releasePullRequest.it(
	"a conflicting release with successful CI regenerates for a new approval",
	[],
	function* ({ pushMain, run, git, setCiRun, check }) {
		yield* pushMain(".changeset/draft.md", PENDING);
		yield* run();
		yield* setCiRun("completed", "success");
		const head = yield* git("rev-parse", "origin/release/next");
		yield* pushMain(".changeset/draft.md", LATER);

		expect(yield* run()).toBe("updated");

		yield* outcomes([
			["release head", () => git("rev-parse", "origin/release/next"), expect.not.stringContaining(head)],
			["release notes", () => git("show", NOTES), expect.stringContaining("Restore the latest draft.")],
			["release validation", () => check().pipe(Effect.as("valid")), "valid"],
			["new approval", () => run(), "unchanged"],
		]);
	},
);

releasePullRequest.it(
	"a conflicting release in the merge queue regenerates for a new approval",
	[],
	function* ({ pushMain, run, git, readGitHub, setCiRun, queue }) {
		yield* pushMain(".changeset/draft.md", PENDING);
		yield* run();
		yield* setCiRun("completed", "success");
		yield* queue();
		const head = yield* git("rev-parse", "origin/release/next");
		const before = yield* readGitHub();
		yield* pushMain(".changeset/draft.md", LATER);

		expect(yield* run()).toBe("updated");

		yield* outcomes([
			["release head", () => git("rev-parse", "origin/release/next"), expect.not.stringContaining(head)],
			["PR", () => readGitHub(), { created: before.created, open: true }],
			["release notes", () => git("show", NOTES), expect.stringContaining("Restore the latest draft.")],
		]);
	},
);

for (const [status, conclusion, reason] of [
	["queued", null, "approved CI queued"],
	["in_progress", null, "approved CI in_progress"],
	["completed", "success", "CI succeeded"],
] as const) {
	releasePullRequest.it(
		`${status} approved CI holds a complete release head and PR notes after an unrelated main push`,
		[],
		function* ({ pushMain, run, git, readGitHub, setCiRun }) {
			yield* pushMain(".changeset/draft.md", PENDING);
			yield* run();
			yield* setCiRun(status, conclusion);
			const head = yield* git("rev-parse", "origin/release/next");
			const before = yield* readGitHub();
			yield* pushMain(".changeset/README.md", "Write changesets for public behavior.\n");

			expect(yield* run()).toBe(`held: ${reason}`);

			yield* outcomes([
				["release head", () => git("rev-parse", "origin/release/next"), head],
				["PR metadata", () => readGitHub(), { body: before.body, title: before.title }],
			]);
		},
	);
	releasePullRequest.it(
		`${status} approved CI regenerates the release when a newer changeset for a package it releases lands on main`,
		[],
		function* ({ pushMain, run, git, setCiRun }) {
			yield* pushMain(".changeset/draft.md", PENDING);
			yield* run();
			yield* setCiRun(status, conclusion);
			const head = yield* git("rev-parse", "origin/release/next");
			expect(yield* git("show", NOTES)).not.toContain("Restore the latest draft.");
			yield* pushMain(".changeset/later.md", LATER);

			expect(yield* run()).toBe("updated");

			yield* outcomes([
				["release head", () => git("rev-parse", "origin/release/next"), expect.not.stringContaining(head)],
				["original release notes", () => git("show", NOTES), expect.stringContaining("Keep a saved draft.")],
				["later release notes", () => git("show", NOTES), expect.stringContaining("Restore the latest draft.")],
			]);
		},
	);
}

for (const conclusion of ["failure", "cancelled"] as const) {
	releasePullRequest.it(
		`${conclusion} after approval lets an unrelated main push refresh the release`,
		[],
		function* ({ pushMain, run, git, setCiRun, check }) {
			yield* pushMain(".changeset/draft.md", PENDING);
			yield* run();
			yield* setCiRun("in_progress");
			const head = yield* git("rev-parse", "origin/release/next");
			yield* pushMain("README.md", "Unrelated main push.\n");
			expect(yield* run()).toBe("held: approved CI in_progress");
			yield* setCiRun("completed", conclusion);
			yield* pushMain("README.md", "Another main push.\n");

			expect(yield* run()).toBe("updated");

			yield* outcomes([
				["release head", () => git("rev-parse", "origin/release/next"), expect.not.stringContaining(head)],
				["original release notes", () => git("show", NOTES), expect.stringContaining("Keep a saved draft.")],
				["released main change", () => git("show", "origin/release/next:README.md"), "Another main push."],
				["validated release", () => check().pipe(Effect.as("valid")), "valid"],
			]);
		},
	);
}

releasePullRequest.it(
	"closing an approved release lets the next push regenerate it",
	[],
	function* ({ pushMain, run, git, close, setCiRun, readGitHub }) {
		yield* pushMain(".changeset/draft.md", PENDING);
		yield* run();
		yield* setCiRun("completed", "success");
		const head = yield* git("rev-parse", "origin/release/next");
		yield* pushMain("README.md", "Unrelated main push.\n");
		expect(yield* run()).toBe("held: CI succeeded");
		yield* close();
		yield* pushMain(".changeset/later.md", LATER);

		expect(yield* run()).toBe("updated");

		yield* outcomes([
			["release head", () => git("rev-parse", "origin/release/next"), expect.not.stringContaining(head)],
			["reopened PR", () => readGitHub(), { open: true }],
			["release notes", () => git("show", NOTES), expect.stringContaining("Restore the latest draft.")],
		]);
	},
);

for (const [removal, conclusion] of [
	["a failed merge group", "failure"],
	["a manual removal from the merge queue", null],
] as const) {
	releasePullRequest.it(
		`${removal} after successful CI lets the next main push regenerate the release`,
		[],
		function* ({ pushMain, run, git, setCiRun, queue, removeFromQueue }) {
			yield* pushMain(".changeset/draft.md", PENDING);
			yield* run();
			yield* setCiRun("completed", "success");
			yield* queue();
			const head = yield* git("rev-parse", "origin/release/next");
			yield* removeFromQueue(conclusion);
			yield* pushMain("README.md", "A main change the frozen release does not carry.\n");

			expect(yield* run()).toBe("updated");

			yield* outcomes([
				["release head", () => git("rev-parse", "origin/release/next"), expect.not.stringContaining(head)],
				["released main change", () => git("show", "origin/release/next:README.md"), "A main change the frozen release does not carry."],
			]);
		},
	);
}

releasePullRequest.it(
	"a regenerated release whose new CI succeeded holds again despite the earlier failed merge group",
	[],
	function* ({ pushMain, run, git, setCiRun, queue, removeFromQueue }) {
		yield* pushMain(".changeset/draft.md", PENDING);
		yield* run();
		yield* setCiRun("completed", "success");
		yield* queue();
		yield* removeFromQueue("failure");
		yield* pushMain("README.md", "A main change the frozen release does not carry.\n");
		yield* run();
		yield* setCiRun("completed", "success");
		const head = yield* git("rev-parse", "origin/release/next");
		yield* pushMain(".changeset/README.md", "Write changesets for public behavior.\n");

		yield* outcomes([
			["run", () => run(), "held: CI succeeded"],
			["release head", () => git("rev-parse", "origin/release/next"), head],
		]);
	},
);
