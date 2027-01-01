import { Array as Arr, Effect } from "effect";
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

wall.it(
	"the janitor takes a line as it was drawn, one piece after the other",
	[guest("alice")],
	function* ({ draws, jobsRun, passes, strangerSees, swept }) {
		const line = yield* draws("alice", [0, 10]);
		yield* passes("10 seconds");
		yield* draws("alice", [20, 30], { done: true, line });
		yield* passes("14 minutes");
		yield* passes("50 seconds");
		yield* jobsRun();
		yield* outcomes([
			["pieces that are gone", swept, [1]],
			["the wall", strangerSees, ["a line of 4 points: live"]],
		]);

		yield* passes("10 seconds");
		yield* jobsRun();
		yield* passes("10 seconds");

		expect(yield* strangerSees()).toStrictEqual([]);
	},
);

wall.it("somebody without an account can neither write, wipe nor plant a flower", [guest("alice")], function* (page) {
	const { jobsRun, plants, strangerSees, strangerSeesFlowers, wipes, writes } = page;
	yield* writes("alice", "hello");
	yield* jobsRun();

	yield* outcomes([
		["planting", () => answered(plants("the stranger", "red")), "failed with unauthorized"],
		["the flowers", strangerSeesFlowers, []],
		["writing", () => answered(writes("the stranger", "me too")), "failed with unauthorized"],
		["wiping", () => answered(wipes("the stranger", "hello")), "failed with unauthorized"],
		["the wall", strangerSees, ["hello: live"]],
	]);
});

wall.it(
	"a stranger watches a line grow piece by piece while alice still draws it",
	[guest("alice")],
	function* ({ draws, strangerSees, strangerWatches }) {
		const line = yield* draws("alice", [0, 10, 20]);
		expect(yield* strangerWatches()).toStrictEqual([[[0, 10, 20]]]);
		yield* draws("alice", [30, 40], { line });
		yield* outcomes([
			[
				"the line",
				strangerWatches,
				[
					[
						[0, 10, 20],
						[30, 40],
					],
				],
			],
			["the wall", strangerSees, ["no words: drawing"]],
		]);

		yield* draws("alice", [], { done: true, line });

		expect(yield* strangerSees()).toStrictEqual(["a line of 5 points: live"]);
	},
);

wall.it(
	"nobody can draw on at bob’s line but bob, and not even bob once it is finished",
	[guest("alice"), guest("bob")],
	function* ({ draws, strangerWatches }) {
		const line = yield* draws("bob", [0, 10, 20]);
		yield* outcomes([["alice goes on with it", () => answered(draws("alice", [99], { line })), "failed with not found"]]);

		yield* draws("bob", [30], { done: true, line });

		yield* outcomes([
			["bob goes on with it", () => answered(draws("bob", [99], { line })), "failed with not found"],
			["the line", strangerWatches, [[[0, 10, 20], [30]]]],
		]);
	},
);

wall.it(
	"everybody sees how far bob rubbed, a save that comes twice counts once, and the note stays",
	[guest("alice"), guest("bob")],
	function* ({ jobsRun, rubs, strangerSees, strangerSeesRubs, writes }) {
		yield* writes("alice", "hello world");
		yield* jobsRun();
		yield* rubs("bob", [
			[500, 500],
			[600, 500],
		]);
		const further = [
			[500, 500],
			[600, 500],
			[700, 500],
		] as const;

		yield* rubs("bob", further);
		yield* rubs("bob", further);

		yield* outcomes([
			["the rubs", strangerSeesRubs, ["smudge 2 on ask-words, 3 points long"]],
			["the wall", strangerSees, ["hello world: live"]],
		]);
	},
);

wall.it("chalk keeps its colour when its creature gets another one", [guest("alice")], function* ({ colours, draws, renamesCreature }) {
	yield* draws("alice", [0, 10, 20], { done: true });

	yield* renamesCreature("alice", "Pip");

	expect(yield* colours()).toStrictEqual(["blue spray 3 of a pink creature with bat wings"]);
});

wall.it("a stranger sees the newest flowers, and only the last one that alice drew", [guest("alice"), guest("bob")], function* (page) {
	const { passes, plants, strangerSeesFlowers } = page;
	yield* plants("alice", "red");
	yield* passes("1 second");
	yield* plants("bob", "blue");
	yield* passes("1 second");

	yield* plants("alice", "white");

	expect(yield* strangerSeesFlowers()).toStrictEqual(["white", "blue"]);
});

wall.it("a full wall shows everything of the last 15 minutes", [guest("alice")], function* ({ draws, strangerSees }) {
	yield* Effect.forEach(Arr.range(1, 60), (length) => draws("alice", Arr.range(0, length), { done: true }));

	expect(yield* strangerSees()).toStrictEqual(
		Arr.range(1, 60)
			.map((length) => `a line of ${length + 1} points: live`)
			.toReversed(),
	);
});
