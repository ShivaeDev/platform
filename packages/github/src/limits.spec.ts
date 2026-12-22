import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { github } from "#test/github.ts";
import { searchBudgetSpentUntil } from "#test/traits.ts";

const PULL_REQUEST = { number: 1, title: "Pull request 1" };
const SEARCH_LIMITED = { path: "/search/issues", remaining: 0, resource: "search", retryAt: "1970-01-01T00:02:00.000Z" };

github.it(
	"a search GitHub refuses until 00:02:00 holds back every search until then but no pull request, and the next search goes through",
	[searchBudgetSpentUntil(120)],
	function* ({ readPull, requests, search, timePasses }) {
		expect(yield* search()).toBe("rate limited on search until 00:02:00");

		yield* outcomes([
			["another search", () => search(), "rate limited on search until 00:02:00"],
			["pull request 1", () => readPull(), PULL_REQUEST],
			["requests GitHub received", () => requests(), ["GET /search/issues?q=private-query-secret 403", "GET /repos/acme/widgets/pulls/1 200"]],
		]);

		yield* timePasses("2 minutes");

		expect(yield* search()).toStrictEqual({ totalCount: 3 });
	},
);

github.it(
	"a secondary limit that names no time stops reads for one minute, for two when it strikes again, and for one after a read has succeeded",
	[],
	function* ({ readPull, secondaryLimitStrikes, timePasses }) {
		yield* secondaryLimitStrikes();
		expect(yield* readPull()).toBe("rate limited on core until 00:01:00");

		yield* timePasses("1 minute");
		yield* secondaryLimitStrikes();
		expect(yield* readPull()).toBe("rate limited on core until 00:03:00");

		yield* timePasses("2 minutes");
		expect(yield* readPull()).toStrictEqual(PULL_REQUEST);
		yield* secondaryLimitStrikes();
		expect(yield* readPull()).toBe("rate limited on core until 00:04:00");
	},
);

github.it(
	"a refused and then blocked search log and trace both refusals but keep the configured token out of failures, logs and spans and the private query out of failures, logs and span events",
	[searchBudgetSpentUntil(120)],
	function* ({ privateQuerySeenIn, rateLimitEvents, rateLimitLogs, search, tokenSeenIn }) {
		yield* search();

		yield* search();

		yield* outcomes([
			["private query seen in", () => privateQuerySeenIn(), []],
			["rate-limit events", () => rateLimitEvents(), [SEARCH_LIMITED, SEARCH_LIMITED]],
			["rate-limit warnings", () => rateLimitLogs(), [SEARCH_LIMITED, SEARCH_LIMITED]],
			["token seen in", () => tokenSeenIn(), []],
		]);
	},
);
