import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { aliceSignedIn, authSql, callHeldAt, lockedAuthTable } from "#test/better-auth/sqlInterruption.ts";

const BROKEN = "Error: terminating connection due to administrator command";
const RELEASED = "Error: Pinned connection was released";

for (const moment of ["before taking a connection", "before running its query"] as const) {
	authSql.it(
		`a session lookup cancelled ${moment} ends as cancelled without console output when the host shuts down`,
		[aliceSignedIn, callHeldAt(moment)],
		function* ({ betterAuthAnswers, callHeld, callOutcome, consoleOutput, interrupt, resumeCall, settled, shutDown, startCall }) {
			yield* startCall("session lookup");
			yield* callHeld();
			yield* interrupt();
			yield* shutDown();

			yield* resumeCall();

			yield* settled();
			yield* outcomes([
				["alice's lookup", () => callOutcome(), "cancelled"],
				["Better Auth's answers", () => betterAuthAnswers(), ["REQUEST_CANCELLED"]],
				["console output", () => consoleOutput(), []],
			]);
		},
	);
}

authSql.it(
	"a session lookup whose connection breaks is unavailable and logged as a server error",
	[aliceSignedIn, lockedAuthTable("session lookup")],
	function* ({ breakConnection, callOutcome, loggedServerErrors, pendingQueries, settled, startCall }) {
		yield* startCall("session lookup");
		expect(yield* pendingQueries(1)).toStrictEqual(["Lock"]);

		yield* breakConnection();

		yield* settled();
		yield* outcomes([
			["alice's lookup", () => callOutcome(), "auth unavailable"],
			["logged server errors", () => loggedServerErrors(), [BROKEN]],
		]);
	},
);

authSql.it(
	"a query whose connection broke before the lookup was cancelled is still logged as a server error when the host shuts down",
	[aliceSignedIn, lockedAuthTable("session lookup"), callHeldAt("after its query was answered")],
	function* ({ breakConnection, callHeld, callOutcome, interrupt, loggedServerErrors, pendingQueries, resumeCall, settled, shutDown, startCall }) {
		yield* startCall("session lookup");
		expect(yield* pendingQueries(1)).toStrictEqual(["Lock"]);
		yield* breakConnection();
		yield* callHeld();
		yield* interrupt();
		yield* shutDown();

		yield* resumeCall();

		yield* settled();
		yield* outcomes([
			["alice's lookup", () => callOutcome(), "cancelled"],
			["logged server errors", () => loggedServerErrors(), [BROKEN]],
		]);
	},
);

authSql.it(
	"a session lookup nobody cancelled is unavailable and logged as a server error when the host releases its connection",
	[aliceSignedIn, callHeldAt("before running its query")],
	function* ({ callHeld, callOutcome, loggedServerErrors, resumeCall, settled, shutDown, startCall }) {
		yield* startCall("session lookup");
		yield* callHeld();
		yield* shutDown();

		yield* resumeCall();

		yield* settled();
		yield* outcomes([
			["alice's lookup", () => callOutcome(), "auth unavailable"],
			["logged server errors", () => loggedServerErrors(), [RELEASED]],
		]);
	},
);
