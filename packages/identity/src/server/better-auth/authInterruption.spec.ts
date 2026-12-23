import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { aliceSignedIn, authSql, lockedSessions } from "#test/better-auth/sqlInterruption.ts";

authSql.it(
	"when alice closes a page whose login query still waits, the query is released, her other page keeps waiting and the log stays quiet",
	[aliceSignedIn, lockedSessions],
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
