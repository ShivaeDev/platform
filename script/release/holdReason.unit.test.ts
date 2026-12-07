import { expect, it } from "vitest";
import { releaseHoldReason } from "#release/holdReason.ts";

const pull = { headRefOid: "current-head", mergeQueueEntry: null, state: "OPEN" };
const currentRun = { createdAt: "2026-12-07T13:10:00Z", headSha: pull.headRefOid };
const succeeded = { ...currentRun, conclusion: "success", status: "completed" };

for (const [name, status, conclusion, expected] of [
	["waiting for approval", "completed", "action_required", undefined],
	["waiting", "waiting", null, undefined],
	["approved and running", "in_progress", null, "approved CI in_progress"],
	["succeeded", "completed", "success", "CI succeeded"],
	["failed", "completed", "failure", undefined],
	["cancelled", "completed", "cancelled", undefined],
	["approved and queued", "queued", null, "approved CI queued"],
] as const) {
	it(`${name} CI determines whether to hold the release`, () => {
		expect(releaseHoldReason(pull, { ...currentRun, conclusion, status })).toBe(expected);
	});
}

it("holds a release in the merge queue even if CI was cancelled", () => {
	expect(
		releaseHoldReason({ ...pull, mergeQueueEntry: { id: "queue-entry" } }, { ...currentRun, conclusion: "cancelled", status: "completed" }),
	).toBe("merge queue");
});

it("releases a closed PR even if its CI succeeded or it was queued", () => {
	expect(
		releaseHoldReason(
			{ ...pull, mergeQueueEntry: { id: "queue-entry" }, state: "CLOSED" },
			{ ...currentRun, conclusion: "success", status: "completed" },
		),
	).toBe(undefined);
});

it("does not hold for CI on a previous head or for a missing run or PR", () => {
	expect(releaseHoldReason(pull, { ...currentRun, conclusion: "success", headSha: "previous-head", status: "completed" })).toBe(undefined);
	expect(releaseHoldReason(pull)).toBe(undefined);
	expect(releaseHoldReason(undefined)).toBe(undefined);
});

it("releases a head whose merge group failed or that left the queue after its approved CI", () => {
	const queueRun = { conclusion: "failure", createdAt: "2026-12-07T13:22:00Z", headSha: "merge-group", status: "completed" };
	expect(releaseHoldReason(pull, succeeded, queueRun)).toBe(undefined);
	expect(releaseHoldReason({ ...pull, removedFromQueueAt: "2026-12-07T13:23:00Z" }, succeeded)).toBe(undefined);
});

it("keeps holding when the merge group verdict or queue removal came before the approved CI", () => {
	const earlier = "2026-12-07T13:00:00Z";
	expect(releaseHoldReason(pull, succeeded, { conclusion: "failure", createdAt: earlier, headSha: "merge-group", status: "completed" })).toBe(
		"CI succeeded",
	);
	expect(releaseHoldReason({ ...pull, removedFromQueueAt: earlier }, succeeded)).toBe("CI succeeded");
	expect(
		releaseHoldReason(pull, succeeded, { conclusion: null, createdAt: "2026-12-07T13:22:00Z", headSha: "merge-group", status: "in_progress" }),
	).toBe("CI succeeded");
});
