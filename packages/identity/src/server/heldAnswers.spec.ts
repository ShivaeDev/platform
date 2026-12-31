import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app, signedIn } from "#test/app/story.ts";

app.it(
	"an invitation that bob leaves open for weeks says so at the very moment it expires",
	[signedIn("bob")],
	function* ({ follows, nextUpdate, timePasses }) {
		yield* follows({ cookie: "bob" }, "invitation");
		yield* timePasses("50 days");
		yield* outcomes([["the invitation", () => nextUpdate("invitation"), "expired"]]);
	},
);

app.it(
	"a page that is refused outside office hours comes back when they begin again",
	[signedIn("alice")],
	function* ({ follows, nextUpdate, timePasses }) {
		yield* follows({ cookie: "alice" }, "officeHours");
		yield* timePasses("6 hours");
		yield* outcomes([["at closing time", () => nextUpdate("officeHours"), "QueryReadDenied"]]);
		yield* timePasses("18 hours");
		yield* outcomes([["the next morning", () => nextUpdate("officeHours"), "come in"]]);
	},
);
