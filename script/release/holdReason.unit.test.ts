import { expect, it } from "vitest";
import { releaseHoldReason } from "#release/holdReason.ts";

const waiting = { mergeQueueEntry: null };
const queued = { mergeQueueEntry: { id: "queue-entry" } };

function removed(removedFromQueueAt: string) {
	return { ...waiting, removedFromQueueAt };
}

function run(status: string, conclusion: string | null = null) {
	return { conclusion, createdAt: "2026-12-07T13:10:00Z", status };
}

it.each([
	["its CI is queued", waiting, run("queued"), "approved CI queued"],
	["its CI is running", waiting, run("in_progress"), "approved CI in_progress"],
	["its CI succeeded", waiting, run("completed", "success"), "CI succeeded"],
	["it is in the merge queue, whatever its CI said", queued, run("completed", "cancelled"), "merge queue"],
	["it left the merge queue before that CI started", removed("2026-12-07T13:00:00Z"), run("completed", "success"), "CI succeeded"],
])("a release is held while %s", (_, pull, latest, reason) => {
	expect(releaseHoldReason(pull, latest)).toBe(reason);
});

it.each([
	["its CI waits for approval", waiting, run("completed", "action_required")],
	["its CI failed", waiting, run("completed", "failure")],
	["its CI was cancelled", waiting, run("completed", "cancelled")],
	["its head has no CI run", waiting, undefined],
	["it left the merge queue after its CI started", removed("2026-12-07T13:23:00Z"), run("completed", "success")],
])("a release may be regenerated when %s", (_, pull, latest) => {
	expect(releaseHoldReason(pull, latest)).toBeUndefined();
});
