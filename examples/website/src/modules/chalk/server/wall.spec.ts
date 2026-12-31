import { expect } from "vitest";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { guest, wall } from "#modules/chalk/test-support/wall.ts";

wall.it("a stranger reads what alice wrote only once the check has let it through", [guest("alice")], function* ({ jobsRun, strangerSees, writes }) {
	yield* writes("alice", "hello from Lisbon");
	expect(["no words: waiting", "no words: checking", "hello from Lisbon: live"]).toContain((yield* strangerSees()).join());

	yield* jobsRun();

	expect(yield* strangerSees()).toStrictEqual(["hello from Lisbon: live"]);
});

wall.it("a stranger never reads an advert, on the wall or as the name of a creature", [guest("alice")], function* (page) {
	const { jobsRun, renamesCreature, replay, strangerSees, writes } = page;
	yield* writes("alice", "buy at https://spam.example");
	yield* jobsRun();

	yield* outcomes([
		["the wall", strangerSees, ["no words: refused"]],
		["the replay", replay, []],
		["the name", () => answered(renamesCreature("alice", "spam.shop")), "failed with bad request"],
	]);
});

wall.it(
	"what bob wipes away leaves the wall, and the replay of the day does not bring it back",
	[guest("alice"), guest("bob")],
	function* ({ jobsRun, passes, replay, strangerSees, wipes, writes }) {
		yield* writes("alice", "something ugly");
		yield* writes("alice", "something nice");
		yield* jobsRun();

		yield* wipes("bob", "something ugly");
		yield* passes("10 seconds");

		yield* outcomes([
			["the wall", strangerSees, ["something nice: live"]],
			["the replay", replay, ["something nice: live"]],
		]);
	},
);

wall.it(
	"the janitor wipes a note after 15 minutes, and the replay of the day still shows it",
	[guest("alice")],
	function* ({ jobsRun, passes, replay, strangerSees, writes }) {
		yield* writes("alice", "hello");
		yield* jobsRun();
		yield* passes("14 minutes");
		yield* jobsRun();
		expect(yield* strangerSees()).toStrictEqual(["hello: live"]);

		yield* passes("1 minute");
		yield* jobsRun();
		yield* passes("10 seconds");

		yield* outcomes([
			["the wall", strangerSees, []],
			["the replay", replay, ["hello: swept"]],
		]);
	},
);

wall.it("somebody without an account can neither write nor wipe", [guest("alice")], function* ({ jobsRun, strangerSees, wipes, writes }) {
	yield* writes("alice", "hello");
	yield* jobsRun();

	yield* outcomes([
		["writing", () => answered(writes("the stranger", "me too")), "failed with unauthorized"],
		["wiping", () => answered(wipes("the stranger", "hello")), "failed with unauthorized"],
		["the wall", strangerSees, ["hello: live"]],
	]);
});
