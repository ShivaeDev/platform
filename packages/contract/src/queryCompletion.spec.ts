import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { broken, completionStory, failed, held, refused, unavailable, watching } from "#test/completionStory.ts";

completionStory.it(
	"a query signals completion after its first value arrives over the socket",
	[],
	function* ({ open, requestFinished, shown, signals }) {
		open();
		yield* requestFinished();

		yield* outcomes([
			["request", () => signals(), { completed: 1, pending: false, subscription: "open" }],
			["shown value", () => shown(), "First"],
		]);
	},
);

completionStory.it(
	"a failed first read signals completion and preserves its declared failure",
	[failed],
	function* ({ open, requestFinished, shown, signals }) {
		open();
		yield* requestFinished();

		yield* outcomes([
			["request", () => signals(), { completed: 1, pending: false }],
			["shown failure", () => shown(), "failed with read failed"],
		]);
	},
);

completionStory.it("the pushed subscription signals that the socket subscription opened", [], function* ({ open, signals, subscriptionAnswered }) {
	open();
	yield* subscriptionAnswered();

	expect(yield* signals()).toMatchObject({ subscription: "open" });
});

completionStory.it(
	"the pushed subscription signals refusal and exposes its policy denial",
	[refused],
	function* ({ open, requestFinished, shown, signals, subscriptionAnswered }) {
		open();
		yield* subscriptionAnswered();
		yield* requestFinished();

		yield* outcomes([
			["subscription", () => signals(), { pending: false, subscription: "refused" }],
			["shown denial", () => shown(), "failed with read denied"],
		]);
	},
);

for (const value of ["Second", "First"]) {
	completionStory.it(
		`the pushed refresh signals completion when its result ${value === "First" ? "equals" : "differs from"} the previous value`,
		[watching()],
		function* ({ announce, refreshed, shown, signals }) {
			expect(yield* shown()).toBe("First");
			const before = yield* signals();

			yield* announce(value);
			yield* refreshed();

			yield* outcomes([
				["completed refresh", () => signals(), { completed: before.completed + 1, pending: false }],
				["shown value", () => shown(), value],
			]);
		},
	);
}

completionStory.it(
	`a failed pushed refresh completes and exposes the handler's declared failure`,
	[watching()],
	function* ({ failRefresh, refreshed, shown, signals }) {
		expect(yield* shown()).toBe("First");
		const before = yield* signals();

		yield* failRefresh();
		yield* refreshed();

		yield* outcomes([
			["completed refresh", () => signals(), { completed: before.completed + 1, pending: false }],
			["shown failure", () => shown(), "failed with read failed"],
		]);
	},
);

completionStory.it(
	"a query stays pending until its subscription delivers the held first answer",
	[held],
	function* ({ open, releaseAnswer, requestFinished, requestReceived, shown, signals, waiting }) {
		open();
		yield* requestReceived();
		yield* outcomes([
			["held request", () => signals(), { completed: 0, pending: true }],
			["waiting", () => waiting(), true],
		]);

		yield* releaseAnswer();
		yield* requestFinished();

		yield* outcomes([
			["completed request", () => signals(), { completed: 1, pending: false }],
			["shown value", () => shown(), "First"],
			["waiting", () => waiting(), false],
		]);
	},
);

completionStory.it(
	"a resume that reads a ServiceUnavailable failure again keeps the client busy until the answer shows",
	[unavailable, watching()],
	function* ({ idle, recovers, resume, shown }) {
		expect(yield* shown()).toBe("failed with service unavailable: Records are resting.");

		recovers();
		resume();
		yield* idle();

		expect(yield* shown()).toBe("First");
	},
);

completionStory.it(
	"a resume the service still refuses settles the query on its failure again",
	[unavailable, watching()],
	function* ({ resume, settles, shown }) {
		resume();
		yield* settles();

		expect(yield* shown()).toBe("failed with service unavailable: Records are resting.");
	},
);

completionStory.it(
	"a screen that closes at the moment its first result arrives leaves no work behind",
	[],
	function* ({ closesOnceSettled, idle, open, work }) {
		open();
		expect(yield* work()).toStrictEqual({ initialQueries: 1, refreshingAtoms: 1 });

		yield* closesOnceSettled();
		yield* idle();

		expect(yield* work()).toStrictEqual({ initialQueries: 0, refreshingAtoms: 0 });
	},
);

completionStory.it(
	"a retry that reads a ServiceUnavailable failure again keeps the client busy until the answer shows",
	[unavailable, watching()],
	function* ({ idle, recovers, secondsPass, shown }) {
		expect(yield* shown()).toBe("failed with service unavailable: Records are resting.");

		recovers();
		yield* secondsPass(2);
		yield* idle();

		expect(yield* shown()).toBe("First");
	},
);

completionStory.it(
	"a retry the service still refuses settles the query on its failure again, so the client goes idle",
	[unavailable, watching()],
	function* ({ idle, secondsPass, shown, waiting }) {
		yield* secondsPass(2);
		yield* idle();

		yield* outcomes([
			["shown failure", () => shown(), "failed with service unavailable: Records are resting."],
			["waiting", () => waiting(), false],
		]);
	},
);

completionStory.it(
	"a retry the service holds keeps the client busy and keeps showing the failure, not waiting, until the service refuses again",
	[unavailable, watching()],
	function* ({ busy, holdsReads, idle, releaseAnswer, secondsPass, shown, waiting }) {
		holdsReads();
		yield* secondsPass(2);
		yield* busy();

		yield* outcomes([
			["shown failure while retrying", () => shown(), "failed with service unavailable: Records are resting."],
			["waiting while retrying", () => waiting(), false],
		]);

		yield* releaseAnswer();
		yield* idle();

		yield* outcomes([
			["shown failure", () => shown(), "failed with service unavailable: Records are resting."],
			["waiting", () => waiting(), false],
		]);
	},
);

completionStory.it(
	"a hand-written query handler that dies answers its read with an internal error in the words the host chose, not the defect",
	[broken],
	function* ({ read }) {
		expect(yield* read()).toBe("failed with internal server error: Records broke.");
	},
);

completionStory.it(
	"a resume the service holds during an outage keeps the client busy and keeps showing the failure, not waiting",
	[unavailable, watching()],
	function* ({ busy, holdsReads, idle, releaseAnswer, resume, shown, waiting }) {
		holdsReads();
		resume();
		yield* busy();

		yield* outcomes([
			["shown failure while resuming", () => shown(), "failed with service unavailable: Records are resting."],
			["waiting while resuming", () => waiting(), false],
		]);

		yield* releaseAnswer();
		yield* idle();

		yield* outcomes([
			["shown failure", () => shown(), "failed with service unavailable: Records are resting."],
			["waiting", () => waiting(), false],
		]);
	},
);

completionStory.it(
	"a hand-written live query whose handler dies shows an internal error in the words the host chose, not the defect",
	[broken, watching()],
	function* ({ shown }) {
		expect(yield* shown()).toBe("failed with internal server error: Records broke.");
	},
);
