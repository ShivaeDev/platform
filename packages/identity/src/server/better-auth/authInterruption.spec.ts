import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { aliceSignedIn, authSql, callHeldAt, lockedTable } from "#test/better-auth/sqlInterruption.ts";

authSql.it(
	"cancelling a caller releases its waiting PostgreSQL query without console output, and leaves another caller's query pending",
	[aliceSignedIn, lockedTable("session")],
	function* ({ consoleOutput, interrupt, pendingQueries, settled, startCall }) {
		yield* startCall("session lookup", "alice's RPC");
		yield* startCall("mounted request", "alice's page");
		expect(yield* pendingQueries(2)).toStrictEqual(["Lock", "Lock"]);

		yield* interrupt("alice's RPC");
		yield* settled("alice's RPC");
		expect(yield* pendingQueries(1)).toStrictEqual(["Lock"]);

		yield* interrupt("alice's page");
		yield* settled();
		yield* outcomes([
			["queries waiting on the lock", () => pendingQueries(0), []],
			["console output after Better Auth settles", () => consoleOutput(), []],
		]);
	},
);

authSql.it(
	"cancelling a caller that waits for its linked accounts releases that query too, without console output",
	[aliceSignedIn, lockedTable("account")],
	function* ({ consoleOutput, interrupt, pendingQueries, settled, startCall }) {
		yield* startCall("provider-account lookup");
		expect(yield* pendingQueries(1)).toStrictEqual(["Lock"]);

		yield* interrupt();
		yield* settled();

		yield* outcomes([
			["queries waiting on the lock", () => pendingQueries(0), []],
			["console output after Better Auth settles", () => consoleOutput(), []],
		]);
	},
);

authSql.it(
	"a session lookup cancelled before it takes a connection ends quietly as cancelled when the host shuts down",
	[aliceSignedIn, callHeldAt("before taking a connection")],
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

authSql.it(
	"a session lookup cancelled between its connection and its query ends just as quietly when the host shuts down",
	[aliceSignedIn, callHeldAt("before running its query")],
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

authSql.it(
	"a query whose connection broke is logged as a server error even when its caller was cancelled afterwards and the host shuts down",
	[aliceSignedIn, lockedTable("session"), callHeldAt("after its query was answered")],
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
			["logged server errors", () => loggedServerErrors(), ["Error: terminating connection due to administrator command"]],
		]);
	},
);
