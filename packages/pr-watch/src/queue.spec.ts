import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { reads, replies } from "#test/github.ts";
import { autoMergeOff, baselineSaved, conflicted, enterpriseBase, inQueue, openPr, watching } from "#test/traits.ts";
import { watch } from "#test/watch.ts";

watch.it(
	"a PR entering the queue prints only queued, with auto-merge on or off, though GitHub clears its auto-merge request",
	[openPr(1, 2), autoMergeOff(2), watching(1, 2), baselineSaved],
	function* ({ entersQueue, poll, printed }) {
		yield* entersQueue(1);
		yield* entersQueue(2);

		yield* poll();

		expect(yield* printed()).toStrictEqual(["PR 1 queued", "PR 2 queued"]);
	},
);

watch.it(
	"PR 1's queue ref on the second page of queue refs prints queued",
	[openPr(1), watching(1), baselineSaved],
	function* ({ poll, printed, queueRefOnSecondPage }) {
		yield* queueRefOnSecondPage(1);

		yield* poll();

		expect(yield* printed()).toStrictEqual(["PR 1 queued"]);
	},
);

watch.it(
	"a first poll of queued PR 1 with a conflict prints conflict and stuck but not queued",
	[openPr(1), inQueue(1), conflicted(1), watching(1)],
	function* ({ poll, printed }) {
		yield* poll();

		expect(yield* printed()).toStrictEqual(["PR 1 conflict", "PR 1 stuck"]);
	},
);

watch.it(
	"queued PR 1 still listed in the queue refs is not confirmed over GraphQL",
	[openPr(1), inQueue(1), watching(1), baselineSaved],
	function* ({ confirmations, poll }) {
		yield* poll();

		expect(yield* confirmations()).toStrictEqual([]);
	},
);

watch.it(
	"a PR stays queued and prints nothing when its queue ref disappears while GraphQL still shows its queue entry or its auto-merge request",
	[openPr(1, 2), inQueue(1), inQueue(2), watching(1, 2), baselineSaved],
	function* ({ poll, printed, queueRefVanishes, savedSnapshot }) {
		yield* queueRefVanishes(1, "queue entry");
		yield* queueRefVanishes(2, "auto-merge request");

		yield* poll();

		yield* outcomes([
			["printed", () => printed(), []],
			["PR 1 with its queue entry", () => savedSnapshot(1), "open, queued"],
			["PR 2 with its auto-merge request", () => savedSnapshot(2), "open, auto-merge, queued"],
		]);
	},
);

watch.it(
	"PR 1 leaving the queue and losing its auto-merge request prints dequeued and auto-merge-off",
	[openPr(1), inQueue(1), watching(1), baselineSaved],
	function* ({ leavesQueue, poll, printed }) {
		yield* leavesQueue(1);

		yield* poll();

		expect(yield* printed()).toStrictEqual(["PR 1 dequeued", "PR 1 auto-merge-off"]);
	},
);

watch.it(
	"a missing queue ref is confirmed by asking GraphQL about acme/project PR 1",
	[openPr(1), inQueue(1), watching(1), baselineSaved],
	function* ({ confirmations, leavesQueue, poll }) {
		yield* leavesQueue(1);

		yield* poll();

		expect(yield* confirmations()).toStrictEqual(["/graphql for acme/project PR 1"]);
	},
);

watch.it(
	"an Enterprise /api/v3 base confirms PR 1's missing queue ref at /api/graphql",
	[openPr(1), inQueue(1), watching(1), enterpriseBase, baselineSaved],
	function* ({ confirmations, leavesQueue, poll }) {
		yield* leavesQueue(1);

		yield* poll();

		expect(yield* confirmations()).toStrictEqual(["/api/graphql for acme/project PR 1"]);
	},
);

watch.it(
	"a dequeued line gives GitHub's reason, or says that GitHub gave none",
	[openPr(1, 2), inQueue(1), inQueue(2), watching(1, 2), baselineSaved],
	function* ({ dequeueReasons, leavesQueue, poll }) {
		yield* leavesQueue(1);
		yield* leavesQueue(2, "failed_checks");

		yield* poll();

		expect(yield* dequeueReasons()).toStrictEqual(["Queue entry removed; GitHub supplied no reason", "failed_checks"]);
	},
);

watch.it(
	"GraphQL errors beside a full answer fail the queue confirmation with their message and keep PR 1 queued",
	[openPr(1), inQueue(1), watching(1), baselineSaved],
	function* ({ answers, lastPoll, leavesQueue, poll, printed, savedSnapshot }) {
		const answer = { repository: { pullRequest: { autoMergeRequest: null, mergeQueueEntry: null, state: "OPEN" } } };
		yield* leavesQueue(1);
		yield* answers(reads.graphql, replies.graphqlErrors(answer, "No such type DequeuedEvent, so it can't be a fragment condition"));

		yield* poll();

		yield* outcomes([
			["poll", () => lastPoll(), "failed: GitHub queue confirmation: No such type DequeuedEvent, so it can't be a fragment condition"],
			["printed", () => printed(), []],
			["saved snapshot of PR 1", () => savedSnapshot(1), "open, queued"],
		]);
	},
);

for (const answer of [
	replies.graphqlPullRequest(null),
	replies.graphqlPullRequest({ autoMergeRequest: null, mergeQueueEntry: null, state: "CLOSED" }),
]) {
	watch.it(
		`a queue confirmation answered with ${answer.description} fails the poll and keeps PR 1 queued`,
		[openPr(1), inQueue(1), watching(1), baselineSaved],
		function* ({ answers, lastPoll, leavesQueue, poll, printed, savedSnapshot }) {
			yield* leavesQueue(1);
			yield* answers(reads.graphql, answer);

			yield* poll();

			yield* outcomes([
				["poll", () => lastPoll(), "failed: Queue confirmation unavailable for PR #1"],
				["printed", () => printed(), []],
				["saved snapshot of PR 1", () => savedSnapshot(1), "open, queued"],
			]);
		},
	);
}

watch.it(
	"queued PR 1 that merged prints merged without a GraphQL queue confirmation",
	[openPr(1), inQueue(1), watching(1), baselineSaved],
	function* ({ answers, confirmations, merges, poll, printed }) {
		yield* merges(1);
		yield* answers(reads.graphql, replies.status(HttpStatus.fromLiteral("InternalServerError")));

		yield* poll();

		yield* outcomes([
			["GraphQL confirmations", () => confirmations(), []],
			["printed", () => printed(), ["PR 1 merged"]],
		]);
	},
);
