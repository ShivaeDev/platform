import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { reads, replies } from "#test/github.ts";
import { githubAnswers, inQueue, mergeabilityPending, mergedStillListed, openPr, polledOnce, watchingFleet } from "#test/traits.ts";
import { watch } from "#test/watch.ts";

const serverError = replies.status(HttpStatus.fromLiteral("InternalServerError"));

watch.it(
	"fleet keeps a PR awaiting its first snapshot while GitHub computes its mergeability or cannot answer its detail or commit status",
	[openPr(1, 2, 3), mergeabilityPending(1), githubAnswers(reads.detail(2), serverError), githubAnswers(reads.status(3), serverError), watchingFleet],
	function* ({ awaitingFirstSnapshot, poll, savedSnapshot }) {
		yield* poll();

		yield* outcomes([
			["awaiting a first snapshot", () => awaitingFirstSnapshot(), ["PR 1", "PR 2", "PR 3"]],
			["PR 1, mergeability pending", () => savedSnapshot(1), "none"],
			["PR 2, no detail", () => savedSnapshot(2), "none"],
			["PR 3, no commit status", () => savedSnapshot(3), "none"],
		]);
	},
);

watch.it(
	"fleet keeps PR 1 awaiting its first snapshot when the queue refs answer HTTP 500",
	[openPr(1), githubAnswers(reads.queueRefs, serverError), watchingFleet],
	function* ({ awaitingFirstSnapshot, poll, savedSnapshot }) {
		yield* poll();

		yield* outcomes([
			["awaiting a first snapshot", () => awaitingFirstSnapshot(), ["PR 1"]],
			["saved snapshot of PR 1", () => savedSnapshot(1), "none"],
		]);
	},
);

watch.it(
	"PRs still awaiting their first snapshot print merged or closed when they leave the open list",
	[openPr(1, 2), mergeabilityPending(1), mergeabilityPending(2), watchingFleet, polledOnce],
	function* ({ awaitingFirstSnapshot, closes, merges, poll, printed }) {
		expect(yield* awaitingFirstSnapshot()).toStrictEqual(["PR 1", "PR 2"]);

		yield* merges(1);
		yield* closes(2);
		yield* poll();

		expect(yield* printed()).toStrictEqual(["PR 1 merged", "PR 2 closed"]);
	},
);

watch.it(
	"fleet prints merged for PR 1, which merged between its listing and its first detail read",
	[openPr(1), mergedStillListed(1), watchingFleet],
	function* ({ poll, printed }) {
		yield* poll();

		expect(yield* printed()).toStrictEqual(["PR 1 merged"]);
	},
);

watch.it(
	"fleet prints merged for PR 1, which merged after its listing, though GitHub still computes its mergeability",
	[openPr(1), mergedStillListed(1), mergeabilityPending(1), watchingFleet],
	function* ({ poll, printed }) {
		yield* poll();

		expect(yield* printed()).toStrictEqual(["PR 1 merged"]);
	},
);

watch.it(
	"interrupting the watcher while it saves the PRs it discovered still leaves PR 1 awaiting its first snapshot",
	[openPr(1), watchingFleet],
	function* ({ awaitingFirstSnapshot, interruptWhileSavingDiscovery }) {
		expect(yield* awaitingFirstSnapshot()).toStrictEqual([]);

		yield* interruptWhileSavingDiscovery();

		expect(yield* awaitingFirstSnapshot()).toStrictEqual(["PR 1"]);
	},
);

watch.it(
	"fleet discovery saves a baseline for PR 2, listed on the second page of open PRs",
	[openPr(1), watchingFleet, polledOnce],
	function* ({ listedOnSecondPage, poll, savedSnapshot }) {
		expect(yield* savedSnapshot(2)).toBe("none");

		yield* listedOnSecondPage(2);
		yield* poll();

		expect(yield* savedSnapshot(2)).toBe("open, auto-merge");
	},
);

watch.it(
	"fleet keeps polling PR 2 after it leaves the open list and prints its closure",
	[openPr(1, 2), watchingFleet, polledOnce],
	function* ({ closes, poll, printed }) {
		yield* closes(2);

		yield* poll();

		expect(yield* printed()).toStrictEqual(["PR 2 closed"]);
	},
);

watch.it(
	"queued PR 1, discovered while GitHub computed its mergeability, reports conflict and stuck once GitHub reports a conflict",
	[openPr(1), inQueue(1), mergeabilityPending(1), watchingFleet, polledOnce],
	function* ({ conflicts, poll, printed }) {
		yield* conflicts(1);

		yield* poll();

		expect(yield* printed()).toStrictEqual(["PR 1 conflict", "PR 1 stuck"]);
	},
);
