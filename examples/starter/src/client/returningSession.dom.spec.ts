import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { returningSession } from "#test-support/returningSession.ts";

returningSession.it(
	"alice creates an account, and when she opens the app again while the server is down she is still signed in",
	[],
	function* ({ opensApp, serverStops }) {
		const first = yield* opensApp("/account");
		expect(yield* first.heading()).toBe("Sign in");

		yield* first.click({ name: "Create an account", role: "button" });
		yield* first.enter({ label: "Name" }, "Alice");
		yield* first.enter({ label: "Email" }, "alice@app.test");
		yield* first.enter({ label: "Password" }, "alice-password");
		yield* first.click({ name: "Create account", role: "button" });
		yield* first.settle();
		expect(yield* first.heading()).toBe("Your account");
		yield* first.closes();
		yield* serverStops();
		const again = yield* opensApp("/account");

		yield* outcomes([
			["page", again.heading, "Your account"],
			["errors", () => again.controlTexts("[role=alert]"), []],
		]);
	},
);
