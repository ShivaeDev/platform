import { expect, it } from "vitest";
import { releaseHoldReason } from "#release/holdReason.ts";

const waiting = { mergeQueueEntry: null };

function run(status: string, conclusion: string | null = null) {
	return { conclusion, createdAt: "2026-12-07T13:10:00Z", status };
}

it.each([
	["its CI is queued", waiting, run("queued"), "approved CI queued"],
	[
		"it left the merge queue before that CI started",
		{ ...waiting, removedFromQueueAt: "2026-12-07T13:00:00Z" },
		run("completed", "success"),
		"CI succeeded",
	],
])("a release is held while %s", (_, pull, latest, reason) => {
	expect(releaseHoldReason(pull, latest)).toBe(reason);
});

it.each([
	["its CI failed", run("completed", "failure")],
	["its CI was cancelled", run("completed", "cancelled")],
	["its head has no CI run", undefined],
])("a release may be regenerated when %s", (_, latest) => {
	expect(releaseHoldReason(waiting, latest)).toBeUndefined();
});
