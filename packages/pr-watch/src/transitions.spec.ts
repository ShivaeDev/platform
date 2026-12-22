import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { autoMergeOff, baselineSaved, failingStatus, inQueue, openPr, watching } from "#test/traits.ts";
import { watch } from "#test/watch.ts";

watch.it(
	"merging, closing, a merge conflict and turning auto-merge off each print their own line",
	[openPr(1, 2, 3, 4), watching(1, 2, 3, 4), baselineSaved],
	function* ({ closes, conflicts, disablesAutoMerge, merges, poll, printed }) {
		yield* merges(1);
		yield* closes(2);
		yield* conflicts(3);
		yield* disablesAutoMerge(4);

		yield* poll();

		expect(yield* printed()).toStrictEqual(["PR 1 merged", "PR 2 closed", "PR 3 conflict", "PR 3 stuck", "PR 4 auto-merge-off"]);
	},
);

watch.it(
	"a transition line carries PR 1's number, head SHA, branch and title",
	[openPr(1), watching(1), baselineSaved],
	function* ({ merges, poll, printedTransitions }) {
		yield* merges(1);

		yield* poll();

		expect(yield* printedTransitions()).toStrictEqual([{ branch: "feature-1", event: "merged", head: "sha1", number: 1, title: "Change 1" }]);
	},
);

watch.it(
	"a transition line after a push carries PR 1's new head SHA, branch and title, line break included",
	[openPr(1), watching(1), baselineSaved],
	function* ({ conflicts, poll, printedTransitions, pushesHead }) {
		yield* pushesHead(1, "new-branch", "new-head", "Changed\ntitle");
		yield* conflicts(1);

		yield* poll();

		expect(yield* printedTransitions()).toStrictEqual([
			{ branch: "new-branch", event: "conflict", head: "new-head", number: 1, title: "Changed\ntitle" },
			{ branch: "new-branch", event: "stuck", head: "new-head", number: 1, title: "Changed\ntitle" },
		]);
	},
);

watch.it(
	"a push that changes only PR 1's branch and title prints nothing and saves the new branch and title",
	[openPr(1), watching(1), baselineSaved],
	function* ({ poll, printed, pushesHead, savedHead }) {
		yield* pushesHead(1, "new-branch", "new-head", "New title");

		yield* poll();

		yield* outcomes([
			["printed", () => printed(), []],
			["saved head", () => savedHead(1), "new-branch: New title"],
		]);
	},
);

watch.it(
	"enabling auto-merge on PR 1 with failing checks prints stuck without repeating checks-failed",
	[openPr(1), autoMergeOff(1), failingStatus(1), watching(1), baselineSaved],
	function* ({ enablesAutoMerge, poll, printed }) {
		yield* enablesAutoMerge(1);

		yield* poll();

		expect(yield* printed()).toStrictEqual(["PR 1 stuck"]);
	},
);

watch.it(
	"a queued PR that merges with a conflict prints only merged, whether GitHub reports it closed or still open",
	[openPr(1, 2), inQueue(1), inQueue(2), watching(1, 2), baselineSaved],
	function* ({ conflicts, merges, mergesStillListed, poll, printed }) {
		yield* conflicts(1);
		yield* merges(1);
		yield* conflicts(2);
		yield* mergesStillListed(2);

		yield* poll();

		expect(yield* printed()).toStrictEqual(["PR 1 merged", "PR 2 merged"]);
	},
);
