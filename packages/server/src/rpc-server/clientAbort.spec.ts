import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { abortableRpc } from "#test/app-host/abortableRpc.ts";
import { collector } from "#test/app-host/collector.ts";
import { postgresHost as cancellation } from "#test/app-host/story.ts";

const annotations = { requestId: "abort-hold", "rpc.method": "hold", "rpc.payload": "<redacted>" };

cancellation.it(
	"a browser that gives up on a save in progress stores nothing and frees the only connection, and the log and the trace call the save interrupted, not failed",
	[abortableRpc("transaction"), collector()],
	function* ({
		browserAborts,
		close,
		connectionStates,
		failureLogs,
		handlerEnding,
		holdTransaction,
		interruptionLogs,
		logMentions,
		rpcSpanMarks,
		serverSpan,
		storedRows,
	}) {
		yield* holdTransaction();
		expect(yield* connectionStates()).toStrictEqual(["idle in transaction"]);

		yield* browserAborts();

		yield* outcomes([
			["handler ending", () => handlerEnding(), "interrupted"],
			["rows read over the freed connection", () => storedRows(), []],
			["failure logs", () => failureLogs(), []],
			["interruption logs", () => interruptionLogs(), [{ annotations, duration: "recorded", level: "Debug" }]],
			["leaked secrets", () => logMentions("abort-secret"), []],
		]);
		yield* close();
		yield* outcomes([
			["span marks", () => rpcSpanMarks(), { hold: "interrupted", rows: "completed" }],
			["aborted span", () => serverSpan("hold"), { attributes: { "request.id": "abort-hold" }, status: "unset" }],
		]);
	},
);

cancellation.it(
	"a browser that leaves a live view stops its stream, and a later save no longer reaches it",
	[abortableRpc("subscription")],
	function* ({ browserAborts, commitChange, handlerEnding, nextHint, openWatch, storedRows, subscriptionCallbacks, subscriptionRegistrations }) {
		yield* openWatch();
		yield* commitChange();
		expect(yield* nextHint()).toBe("changed");
		yield* browserAborts();
		const notified = yield* subscriptionCallbacks();

		yield* commitChange();

		yield* outcomes([
			["handler ending", () => handlerEnding(), "interrupted"],
			["registrations", () => subscriptionRegistrations(), []],
			["stored rows", () => storedRows(), ["committed", "committed"]],
			["subscription callbacks", () => subscriptionCallbacks(), notified],
		]);
	},
);
