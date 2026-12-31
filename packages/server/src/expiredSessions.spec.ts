import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { signInApp, sweptBy } from "#test/signInApp.ts";

for (const [sweeper, app] of [
	["a worker", "an app with a worker"],
	["the web server", "an app without a worker"],
	["the web server of an app without roles", "an app whose sign-in has no roles and that lists the Sessions page itself"],
] as const) {
	signInApp.it(
		`${app} removes an expired session within a day and keeps the live one`,
		[sweptBy(sweeper)],
		function* ({ daysPass, signedInTwo, storedSessions }) {
			yield* signedInTwo();
			expect(yield* storedSessions()).toStrictEqual(["stranger-1", "stranger-2"]);

			yield* daysPass(1);

			expect(yield* storedSessions()).toStrictEqual(["stranger-2"]);
		},
	);
}

signInApp.it(
	"a guest leaves the app after a day, and a member stays",
	[sweptBy("a worker of an app with guests")],
	function* ({ daysPass, guestAndMember, storedSessions }) {
		yield* guestAndMember();

		yield* daysPass(1);

		expect(yield* storedSessions()).toStrictEqual(["stranger-2"]);
	},
);

signInApp.it(
	"what somebody deleted is still in the database after 29 days, and the worker has erased it after 31",
	[],
	function* ({ daysPass, deletesList, storedLists }) {
		yield* deletesList("Films");
		yield* daysPass(29);
		yield* outcomes([["the lists in the database", () => storedLists(), ["Films"]]]);

		yield* daysPass(2);

		yield* outcomes([["the lists in the database", () => storedLists(), []]]);
	},
);
