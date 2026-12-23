import { expect } from "vitest";
import { jobsRunInTheWebServer, sessionSweep } from "#test/sessionSweepStory.ts";

sessionSweep.it(
	"a worker whose app describes its sign-in removes expired sessions within a day and keeps the live ones",
	[],
	function* ({ aDayPasses, signedInTwo, storedSessions }) {
		yield* signedInTwo();
		expect(yield* storedSessions()).toStrictEqual(["stranger-1", "stranger-2"]);

		yield* aDayPasses();

		expect(yield* storedSessions()).toStrictEqual(["stranger-2"]);
	},
);

sessionSweep.it(
	"an app without a worker has its web server remove them",
	[jobsRunInTheWebServer],
	function* ({ aDayPasses, signedInTwo, storedSessions }) {
		yield* signedInTwo();

		yield* aDayPasses();

		expect(yield* storedSessions()).toStrictEqual(["stranger-2"]);
	},
);
