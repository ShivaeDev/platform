import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { earlyStartStory } from "#test/early-start/story.ts";

earlyStartStory.it(
	"in a browser that does not remember her, alice is known and connected before the app runs, and the app asks and connects no second time",
	[],
	function* ({ appAsks, appConnects, connected, heard, opensThePage }) {
		yield* opensThePage("alice");
		yield* connected();

		yield* outcomes([
			["the app asks", () => appAsks(), "alice"],
			["the app connects", () => appConnects(), "connected"],
			["the host heard", () => heard(), ["who is there?", "a connection"]],
			["the app asks again", () => appAsks(), "alice"],
			["the host heard then", () => heard(), ["who is there?", "a connection", "who is there?"]],
		]);
	},
);

earlyStartStory.it("a visitor's page opens no connection", [], function* ({ appAsks, heard, opensThePage }) {
	yield* opensThePage("a visitor");

	yield* outcomes([
		["the app asks", () => appAsks(), "nobody"],
		["the host heard", () => heard(), ["who is there?"]],
	]);
});

earlyStartStory.it(
	"a browser that remembers alice shows her stored page first and leaves the question to the app",
	[],
	function* ({ appAsks, heard, opensThePage }) {
		yield* opensThePage("alice", true);

		yield* outcomes([
			["the host heard", () => heard(), []],
			["the app asks", () => appAsks(), "alice"],
			["the host heard then", () => heard(), ["who is there?"]],
		]);
	},
);
