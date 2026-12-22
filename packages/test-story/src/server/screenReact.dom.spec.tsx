import { outcomes } from "#server/outcomes.ts";
import { driverScreen } from "#test/driverScreen.tsx";

driverScreen.it(
	"entering, clicking and settling drive a React screen without an act warning",
	[],
	function* ({ click, enter, fieldValue, renderedDraft, respond, settle, text }) {
		yield* enter("input", "New draft");
		yield* click("button");
		yield* respond("News arrived");
		yield* settle();

		yield* outcomes([
			["the field", () => fieldValue(), "New draft"],
			["the rendered draft", () => renderedDraft(), "New draft"],
			["the heading", () => text("h1"), "News arrived"],
		]);
	},
);
