import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { github } from "#test/github.ts";
import { answers, spent } from "#test/traits.ts";

const ONE = { number: 1, title: "Pull request 1" };
const SEARCH = "GET /search/issues?q=private-query-secret";

github.it(
	"a refused search waits for the time GitHub names without asking again, while reads go on",
	[spent("search", 120)],
	function* ({ callsSent, read, search, timePasses }) {
		const limited = "rate limited on search until 00:02:00";
		yield* outcomes([
			["search", () => search(), limited],
			["read", () => read(), ONE],
			["search again", () => search(), limited],
		]);

		yield* timePasses("2 minutes");
		yield* outcomes([
			["search after the reset", () => search(), "3 found"],
			[
				"requests",
				() => callsSent(),
				[`${SEARCH} 403 with alice's token 1`, "GET /repos/acme/widgets/pulls/1 200 with alice's token 1", `${SEARCH} 200 with alice's token 1`],
			],
		]);
	},
);

github.it("a limit that names no time waits one minute, then two, and one again after a success", [], function* ({ limitStrikes, read, timePasses }) {
	yield* limitStrikes();
	yield* outcomes([["first limit", () => read(), "rate limited on core until 00:01:00"]]);

	yield* timePasses("1 minute");
	yield* limitStrikes();
	yield* outcomes([["second limit", () => read(), "rate limited on core until 00:03:00"]]);

	yield* timePasses("2 minutes");
	yield* outcomes([["success", () => read(), ONE]]);
	yield* limitStrikes();
	yield* outcomes([["limit after a success", () => read(), "rate limited on core until 00:04:00"]]);
});

github.it(
	"a spent GraphQL budget and a spent REST budget each stop only their own calls, and an application can read both",
	[spent("graphql", 120)],
	function* ({ budgets, call, read, spend, timePasses }) {
		yield* outcomes([
			["GraphQL", () => call("graphql"), "rate limited on graphql until 00:02:00"],
			["REST", () => read(), ONE],
			["budgets", () => budgets(), { core: "4999 of 5000", graphql: "0 of 5000" }],
		]);

		yield* spend("core", 240);
		yield* read();
		yield* timePasses("2 minutes");
		yield* outcomes([
			["REST", () => read(), "rate limited on core until 00:04:00"],
			["GraphQL", () => call("graphql"), { data: { nodes: [{ login: "alice" }, { login: "bob" }] }, errors: [] }],
			["budgets", () => budgets(), { core: "0 of 5000", graphql: "4999 of 5000" }],
		]);
	},
);

const exchangeLimited = answers("token", "a limit of two minutes", { headers: { "retry-after": "120" }, status: 429 });

github.it(
	"a token exchange that GitHub limits makes every read wait as long as GitHub says, without asking again",
	[exchangeLimited],
	function* ({ read, requests, timePasses }) {
		const limited = "rate limited on core until 00:02:00";
		const exchange = "POST /app/installations/7/access_tokens";
		yield* outcomes([
			["read", () => read(), limited],
			["next read", () => read(), limited],
			["requests", () => requests(), [`${exchange} 429 with the App's JWT`]],
		]);

		yield* timePasses("2 minutes");
		yield* outcomes([["read two minutes later", () => read(), ONE]]);
	},
);
