import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import type { Answer } from "#test/github.ts";
import { reads } from "#test/github.ts";
import { autoMergeOff, baselineSaved, checksAre, inQueue, openPr, watching } from "#test/traits.ts";
import { watch } from "#test/watch.ts";

const passedCheck = { conclusion: "success", name: "CI", status: "completed" };
const failedOptionalCheck = { conclusion: "failure", name: "Entire Gates", required: false };
const runningCheck = { conclusion: null, name: "Queue CI", status: "in_progress" };

watch.it(
	"a PR entering the queue prints only queued, whether a failing optional app check has completed or still runs",
	[
		openPr(1, 2),
		autoMergeOff(1),
		autoMergeOff(2),
		checksAre(1, passedCheck, { ...failedOptionalCheck, status: "completed" }, runningCheck),
		checksAre(2, passedCheck, { ...failedOptionalCheck, status: "in_progress" }, runningCheck),
		watching(1, 2),
		baselineSaved,
	],
	function* ({ entersQueue, poll, printed }) {
		yield* entersQueue(1);
		yield* entersQueue(2);

		yield* poll();

		expect(yield* printed()).toStrictEqual(["PR 1 queued", "PR 2 queued"]);
	},
);

watch.it(
	"queued PR 1 prints checks-failed and stuck when a required check fails next to a failing optional app check",
	[openPr(1), inQueue(1), watching(1), baselineSaved],
	function* ({ checksBecome, poll, printed }) {
		yield* checksBecome(1, [
			{ conclusion: "failure", name: "CI", status: "completed" },
			{ conclusion: "failure", name: "Entire Gates", required: false, status: "completed" },
		]);

		yield* poll();

		expect(yield* printed()).toStrictEqual(["PR 1 checks-failed", "PR 1 stuck"]);
	},
);

watch.it(
	"an optional app check that needs action leaves PR 1 ready to merge",
	[openPr(1), watching(1), baselineSaved],
	function* ({ checksBecome, poll, printed, savedSnapshot }) {
		yield* checksBecome(1, [{ conclusion: "action_required", name: "Entire Gates", required: false, status: "completed" }]);

		yield* poll();

		yield* outcomes([
			["printed", () => printed(), []],
			["saved snapshot of PR 1", () => savedSnapshot(1), "open, auto-merge"],
		]);
	},
);

watch.it(
	"an optional commit status prints nothing, whether it failed or is pending",
	[openPr(1, 2, 3), watching(1, 2, 3), baselineSaved],
	function* ({ optionalStatusBecomes, poll, printed }) {
		yield* optionalStatusBecomes(1, "failure");
		yield* optionalStatusBecomes(2, "error");
		yield* optionalStatusBecomes(3, "pending");

		yield* poll();

		expect(yield* printed()).toStrictEqual([]);
	},
);

watch.it(
	"a failed check run counts as required when GitHub returns its required flag on a second page",
	[openPr(1), watching(1), baselineSaved],
	function* ({ checkConcludes, poll, printed, requiredFlagsOnSecondPage }) {
		yield* checkConcludes(1, { conclusion: "failure", status: "completed" });
		yield* requiredFlagsOnSecondPage(1);

		yield* poll();

		expect(yield* printed()).toStrictEqual(["PR 1 checks-failed", "PR 1 stuck"]);
	},
);

const unavailableFlags: readonly (readonly [Answer, string])[] = [
	[{ description: "a missing repository", reply: { body: { data: { repository: null } } } }, "Invalid GitHub checks response"],
	[
		{ description: "a missing repository and errors", reply: { body: { data: { repository: null }, errors: [{ message: "Partial response" }] } } },
		"GitHub required checks: Partial response",
	],
];

for (const [answer, failure] of unavailableFlags) {
	watch.it(
		`required-check flags answered with ${answer.description} fail the poll as "${failure}" and keep PR 1's snapshot`,
		[openPr(1), watching(1), baselineSaved],
		function* ({ answers, checkConcludes, lastPoll, poll, printed, savedSnapshot }) {
			yield* checkConcludes(1, { conclusion: "failure", status: "completed" });
			yield* answers(reads.requiredChecks, answer);

			yield* poll();

			yield* outcomes([
				["poll", () => lastPoll(), `failed: ${failure}`],
				["printed", () => printed(), []],
				["saved snapshot of PR 1", () => savedSnapshot(1), "open, auto-merge"],
			]);
		},
	);
}
