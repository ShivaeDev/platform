import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { poolOccupied, races, strangerQueues } from "#test/races.ts";

races.it("guarded writes let one of three take the last place, after all three waited for it", [], function* ({ race, raceTally, waitingAtRelease }) {
	yield* race("guarded");

	yield* outcomes([
		["the race", () => raceTally(), { claimed: 1, full: 2 }],
		["sessions waiting when the holder let go", () => waitingAtRelease(), 3],
	]);
});

races.it("unguarded writes let all three take the last place, so the race shows the bug", [], function* ({ race, raceResults }) {
	yield* race("unguarded");

	expect(yield* raceResults()).toStrictEqual({ claims: ["alice", "bob", "charlie"], failures: [] });
});

races.it("the SQL error of one contender is his own result and leaves the others alone", [], function* ({ bobFailsInRace, raceResults }) {
	yield* bobFailsInRace();

	expect(yield* raceResults()).toStrictEqual({ claims: ["alice", "charlie"], failures: ["SQLSTATE 22012: division by zero"] });
});

races.it(
	"a session that queues on the lock without being in the race does not count as a contender",
	[strangerQueues],
	function* ({ race, raceTally, waitingAtRelease }) {
		yield* race("guarded");

		yield* outcomes([
			["the race", () => raceTally(), { claimed: 1, full: 2 }],
			["sessions waiting when the holder let go", () => waitingAtRelease(), 4],
		]);
	},
);

races.it("a contender that never waits on the lock ends the race at once and is named", [], function* ({ bobTakesNoLock }) {
	expect(yield* bobTakesNoLock()).toBe("failed with Waited for 2 contenders to block on the lock, but contender 1 finished first; 1 blocked");
});

races.it("with release commit, a contender reads what the holder wrote", [], function* ({ contenderReadsAfterCommit }) {
	expect(yield* contenderReadsAfterCommit()).toStrictEqual(["holder"]);
});

races.it("a race whose holder gets no connection ends at its deadline", [poolOccupied], function* ({ raceOnBusyPool }) {
	expect(yield* raceOnBusyPool()).toMatch(/^failed with Operation timed out after/u);
});

races.it("a save waits while the story holds its row, and ends once the story lets go", [], function* ({ itemValue, savesBehindLock }) {
	const save = yield* savesBehindLock("milk");
	expect(yield* itemValue()).toBe("seed");

	yield* save.release;

	expect(yield* itemValue()).toBe("milk");
});

races.it("a lock that PostgreSQL refuses fails the story at once", [], function* ({ holdsMissingTable }) {
	expect(yield* holdsMissingTable()).toBe('failed with SQLSTATE 42P01: relation "nothing" does not exist');
});
