import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { startingDatabase } from "#test/startingDatabase.ts";

startingDatabase.it(
	"a query that starts while PostgreSQL refuses connections waits on the connect retry schedule and runs once PostgreSQL accepts them",
	[],
	function* ({ answerAfterRetry, becomesReachable, queryAfterFirstRefusal, stillWaiting }) {
		yield* queryAfterFirstRefusal();
		yield* becomesReachable();

		yield* outcomes([
			["the query before the retry is due", () => stillWaiting(), "waiting"],
			["the query's answer after the retry", () => answerAfterRetry(), "answered"],
		]);
	},
);
