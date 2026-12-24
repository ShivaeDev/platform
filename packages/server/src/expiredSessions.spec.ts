import { expect } from "vitest";
import { jobsRunInTheWebServer, sessionSweep, signInWithoutRoles, strangersMayTry } from "#test/sessionSweepStory.ts";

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

sessionSweep.it(
	"an app whose sign-in has no roles starts with a page of its own at a ready page's address, and its expired sessions go too",
	[signInWithoutRoles],
	function* ({ aDayPasses, signedInTwo, storedSessions }) {
		yield* signedInTwo();

		yield* aDayPasses();

		expect(yield* storedSessions()).toStrictEqual(["stranger-2"]);
	},
);

sessionSweep.it(
	"a guest leaves the app after a day, and a member stays",
	[strangersMayTry],
	function* ({ aDayPasses, guestAndMember, storedSessions }) {
		yield* guestAndMember();

		yield* aDayPasses();

		expect(yield* storedSessions()).toStrictEqual(["stranger-2"]);
	},
);
