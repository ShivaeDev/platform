import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { releasePullRequest } from "#release/test-support/pullRequest.ts";

const PENDING = '---\n"@shivaedev/platform": patch\n---\n\n### Fixed\n\n- Keep a saved draft.\n';
const MAIN_CHANGE = "A main change the frozen release does not carry.";

releasePullRequest.it(
	"a failed merge group behind a crowded merge queue still lets the next main push regenerate the release",
	[],
	function* ({ failMergeGroup, git, otherMergeGroups, pushMain, queue, run, setCiRun }) {
		yield* pushMain(".changeset/draft.md", PENDING);
		yield* run();
		yield* otherMergeGroups(60, 20_000);
		yield* setCiRun("completed", "success");
		yield* queue();
		yield* failMergeGroup();
		yield* otherMergeGroups(25, 20_000);
		const head = yield* git("rev-parse", "origin/release/next");
		yield* pushMain("README.md", `${MAIN_CHANGE}\n`);

		expect(yield* run()).toBe("updated");

		yield* outcomes([
			["release head", () => git("rev-parse", "origin/release/next"), expect.not.stringContaining(head)],
			["released main change", () => git("show", "origin/release/next:README.md"), MAIN_CHANGE],
		]);
	},
);

releasePullRequest.it(
	"a merge-group page over the response limit fails with the read that overflowed",
	[],
	function* ({ failMergeGroup, failureMessage, otherMergeGroups, pushMain, queue, run, setCiRun }) {
		yield* pushMain(".changeset/draft.md", PENDING);
		yield* run();
		yield* setCiRun("completed", "success");
		yield* queue();
		yield* failMergeGroup();
		yield* otherMergeGroups(1, 1_100_000);
		yield* pushMain("README.md", `${MAIN_CHANGE}\n`);

		expect(yield* failureMessage()).toBe(
			"ReleaseError: GitHub read /repos/example/workspace/actions/workflows/ci.yml/runs?event=merge_group&created=%3E%3D2026-12-07T13%3A01%3A00.000Z&per_page=20&page=1 returned more than 1048576 bytes",
		);
	},
);
