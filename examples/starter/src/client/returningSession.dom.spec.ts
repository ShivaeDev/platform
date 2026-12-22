import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { returningSession } from "#test-support/returningSession.ts";

returningSession.it(
	"alice opens the app again while the server is down and is still signed in, on her account page",
	[],
	function* ({ opensApp, serverStops }) {
		const before = yield* opensApp("/account");
		expect(yield* before.heading()).toBe("Your account");
		yield* before.closes();
		yield* serverStops();

		const again = yield* opensApp("/account");

		yield* outcomes([
			["page", again.heading, "Your account"],
			["errors", () => again.controlTexts("[role=alert]"), []],
		]);
	},
);
