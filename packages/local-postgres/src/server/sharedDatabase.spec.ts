import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { psqlNotInstalled, sharedContainer, sharedDatabase } from "#test/sharedDatabase.ts";

sharedDatabase.it(
	"preparing creates the app's missing database, and preparing it again keeps its rows",
	[],
	function* ({ databases, prepare, rows, saves }) {
		expect(yield* databases()).toStrictEqual([]);

		yield* prepare();
		yield* saves("a note");
		yield* prepare();

		expect(yield* rows()).toBe("a note");
	},
);

sharedDatabase.it(
	"a failing query through psql shows PostgreSQL's message, and neither that failure nor the command line shows the password",
	[],
	function* ({ failure, passwordShown, runsFailingQuery }) {
		yield* runsFailingQuery();

		yield* outcomes([
			["failure", () => failure(), "ERROR:  division by zero"],
			["password shown", () => passwordShown(), false],
		]);
	},
);

sharedDatabase.it.runIf(sharedContainer)(
	"without psql, a failing query through the container's own client shows PostgreSQL's message, and neither that failure nor the command line shows the password",
	[psqlNotInstalled],
	function* ({ failure, passwordShown, runsFailingQuery }) {
		yield* runsFailingQuery();

		yield* outcomes([
			["failure", () => failure(), "ERROR:  division by zero"],
			["password shown", () => passwordShown(), false],
		]);
	},
);

sharedDatabase.it("a script can query the URL that the app itself uses, with its schema and pool settings", [], function* ({ answer, query }) {
	yield* query("schema=public&connection_limit=1&pool_timeout=10&pgbouncer=true", "SELECT 'answered'");

	expect(yield* answer()).toBe("answered");
});
