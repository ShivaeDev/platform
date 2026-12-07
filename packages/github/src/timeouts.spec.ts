import { expect } from "vitest";
import { github } from "#test/github.ts";

github.it(
	"a read GitHub never answers fails as a transport failure after thirty seconds, and the next read succeeds",
	[],
	function* ({ githubGoesSilent, readPull, requestTimeoutPasses, startReadingPull }) {
		yield* githubGoesSilent();
		yield* startReadingPull();

		expect(yield* requestTimeoutPasses()).toBe("transport failure at /repos/acme/widgets/pulls/1");

		const next = yield* readPull();
		expect(next).toStrictEqual({ number: 1, title: "Pull request 1" });
	},
);

github.it(
	"a read whose body GitHub never sends fails as a transport failure after thirty seconds, and another read succeeds",
	[],
	function* ({ githubStallsBody, readPull, requestTimeoutPasses, startReadingPull }) {
		yield* githubStallsBody();
		yield* startReadingPull();

		expect(yield* requestTimeoutPasses()).toBe("transport failure at /repos/acme/widgets/pulls/1");

		const other = yield* readPull(2);
		expect(other).toStrictEqual({ number: 2, title: "Pull request 2" });
	},
);
