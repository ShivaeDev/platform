import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { dayStartsAt, livesIn } from "#test/app/preferenceTraits.ts";
import { app, signedIn } from "#test/app/story.ts";

app.it(
	"alice leaves her page open: when her own day ends at four in the morning in Berlin it shows the next one, and so it does the night after",
	[dayStartsAt("04:00"), signedIn("alice"), livesIn({ alice: "Europe/Berlin" })],
	function* ({ follows, nextUpdate, timePasses }) {
		yield* follows({ cookie: "alice" }, "today");
		yield* follows({ cookie: "alice" }, "dayOfNow");
		yield* follows({ cookie: "alice" }, "dayOfAccount");
		yield* timePasses("15 hours");
		yield* outcomes([
			["today", () => nextUpdate("today"), "2026-11-05"],
			["a query that asks for the day of now", () => nextUpdate("dayOfNow"), "2026-11-05"],
			["her account, for a page without a query of its own", () => nextUpdate("dayOfAccount"), "2026-11-05"],
		]);
		yield* timePasses("1 day");
		yield* outcomes([["the night after", () => nextUpdate("today"), "2026-11-06"]]);
	},
);
