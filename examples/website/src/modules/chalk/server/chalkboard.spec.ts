import { Array as Arr, Effect } from "effect";
import { expect } from "vitest";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { chalkboard, guest } from "#modules/chalk/test-support/chalkboard.ts";

// Visitors write and draw in chalk over the website together. A guest may do so and has a creature, a little avatar; the stranger only looks.
// `runDueJobs` does what is due by then: the check of new texts, and the janitor, who removes ("sweeps") each piece of chalk 15 minutes after it was
// drawn. Lines are given by the x of their points. They are drawn with blue spray of strength 3, and the wiper smudges with strength 2, on the sheet
// "ask-words". A removed note stays in the answer for a few seconds, so that browsers can show how it disappears.
const UNTIL_REMOVED_NOTE_IS_GONE = "10 seconds";

chalkboard.it(
	"a stranger reads what alice wrote only once the check has let it through",
	[guest("alice")],
	function* ({ runDueJobs, strangerSees, writes }) {
		yield* writes("alice", "hello from Lisbon");
		expect(["no words: waiting", "no words: checking", "hello from Lisbon: live"]).toContain((yield* strangerSees()).join());

		yield* runDueJobs();

		expect(yield* strangerSees()).toStrictEqual(["hello from Lisbon: live"]);
	},
);

chalkboard.it("a stranger never reads an advert, on the chalkboard or as the name of a creature", [guest("alice")], function* (page) {
	const { runDueJobs, renamesCreature, strangerSeesLastDay, strangerSees, writes } = page;
	yield* writes("alice", "buy at https://spam.example");
	yield* runDueJobs();

	yield* outcomes([
		["the chalkboard", strangerSees, ["no words: refused"]],
		["the replay", strangerSeesLastDay, []],
		["the name", () => answered(renamesCreature("alice", "spam.shop")), "failed with bad request"],
	]);
});

chalkboard.it(
	"a note that bob wipes away leaves the chalkboard, and the replay of the last day does not show it either",
	[guest("alice"), guest("bob")],
	function* ({ runDueJobs, passes, strangerSeesLastDay, strangerSees, wipes, writes }) {
		yield* writes("alice", "something ugly");
		yield* writes("alice", "something nice");
		yield* runDueJobs();

		yield* wipes("bob", "something ugly");
		yield* passes(UNTIL_REMOVED_NOTE_IS_GONE);

		yield* outcomes([
			["the chalkboard", strangerSees, ["something nice: live"]],
			["the replay", strangerSeesLastDay, ["something nice: live"]],
		]);
	},
);

chalkboard.it(
	"the janitor removes a text after 15 minutes, and the replay of the last day still shows it",
	[guest("alice")],
	function* ({ runDueJobs, passes, strangerSeesLastDay, strangerSees, writes }) {
		yield* writes("alice", "hello");
		yield* runDueJobs();
		yield* passes("14 minutes");
		yield* runDueJobs();
		expect(yield* strangerSees()).toStrictEqual(["hello: live"]);

		yield* passes("1 minute");
		yield* runDueJobs();
		yield* passes(UNTIL_REMOVED_NOTE_IS_GONE);

		yield* outcomes([
			["the chalkboard", strangerSees, []],
			["the replay", strangerSeesLastDay, ["hello: swept"]],
		]);
	},
);

chalkboard.it(
	"the janitor removes a line piece by piece, each 15 minutes after it was drawn",
	[guest("alice")],
	function* ({ draws, runDueJobs, passes, strangerSees, strangerSeesSweptPieceCounts }) {
		const lineId = yield* draws("alice", [0, 10]);
		yield* passes("10 seconds");
		yield* draws("alice", [20, 30], { done: true, line: lineId });
		yield* passes("14 minutes");
		yield* passes("50 seconds");
		yield* runDueJobs();
		yield* outcomes([
			["how many pieces of the line are gone", strangerSeesSweptPieceCounts, [1]],
			["the chalkboard", strangerSees, ["a line of 4 points: live"]],
		]);

		yield* passes("10 seconds");
		yield* runDueJobs();
		yield* passes(UNTIL_REMOVED_NOTE_IS_GONE);

		expect(yield* strangerSees()).toStrictEqual([]);
	},
);

chalkboard.it("somebody without an account can neither write, wipe nor plant a flower", [guest("alice")], function* (page) {
	const { runDueJobs, plants, strangerSees, strangerSeesFlowers, wipes, writes } = page;
	yield* writes("alice", "hello");
	yield* runDueJobs();

	yield* outcomes([
		["planting", () => answered(plants("the stranger", "red")), "failed with unauthorized"],
		["the flowers", strangerSeesFlowers, []],
		["writing", () => answered(writes("the stranger", "me too")), "failed with unauthorized"],
		["wiping", () => answered(wipes("the stranger", "hello")), "failed with unauthorized"],
		["the chalkboard", strangerSees, ["hello: live"]],
	]);
});

chalkboard.it(
	"a stranger watches a line grow piece by piece while alice still draws it",
	[guest("alice")],
	function* ({ draws, strangerSees, strangerSeesLinesBeingDrawn }) {
		const lineId = yield* draws("alice", [0, 10, 20]);
		expect(yield* strangerSeesLinesBeingDrawn()).toStrictEqual([[[0, 10, 20]]]);
		yield* draws("alice", [30, 40], { line: lineId });
		yield* outcomes([
			[
				"the line",
				strangerSeesLinesBeingDrawn,
				[
					[
						[0, 10, 20],
						[30, 40],
					],
				],
			],
			["the chalkboard", strangerSees, ["no words: drawing"]],
		]);

		yield* draws("alice", [], { done: true, line: lineId });

		expect(yield* strangerSees()).toStrictEqual(["a line of 5 points: live"]);
	},
);

chalkboard.it(
	"only bob can continue his line, and not even he can once it is finished",
	[guest("alice"), guest("bob")],
	function* ({ draws, strangerSeesLinesBeingDrawn }) {
		const lineId = yield* draws("bob", [0, 10, 20]);
		yield* outcomes([["alice continues it", () => answered(draws("alice", [99], { line: lineId })), "failed with not found"]]);

		yield* draws("bob", [30], { done: true, line: lineId });

		yield* outcomes([
			["bob continues it", () => answered(draws("bob", [99], { line: lineId })), "failed with not found"],
			["the line", strangerSeesLinesBeingDrawn, [[[0, 10, 20], [30]]]],
		]);
	},
);

chalkboard.it(
	"everybody sees how far bob has smudged with the wiper, saving the same path again adds none, and the note stays",
	[guest("alice"), guest("bob")],
	function* ({ runDueJobs, smudges, strangerSees, strangerSeesWiperPaths, writes }) {
		yield* writes("alice", "hello world");
		yield* runDueJobs();
		const path = [
			[500, 500],
			[600, 500],
			[700, 500],
		] as const;
		yield* smudges("bob", path.slice(0, 2));

		yield* smudges("bob", path);
		yield* smudges("bob", path);

		yield* outcomes([
			["the wiper paths", strangerSeesWiperPaths, ["smudge 2 on ask-words, 3 points long"]],
			["the chalkboard", strangerSees, ["hello world: live"]],
		]);
	},
);

chalkboard.it(
	"chalk keeps its colour when the creature of whoever drew it gets a new look",
	[guest("alice")],
	function* ({ strangerSeesChalkAndCreatures, draws, renamesCreature }) {
		yield* draws("alice", [0, 10, 20], { done: true });

		yield* renamesCreature("alice", "Pip");

		expect(yield* strangerSeesChalkAndCreatures()).toStrictEqual(["blue spray 3 of a pink creature with bat wings"]);
	},
);

chalkboard.it("a stranger sees the newest flowers, and of alice only the last one that she drew", [guest("alice"), guest("bob")], function* (page) {
	const { passes, plants, strangerSeesFlowers } = page;
	yield* plants("alice", "red");
	yield* passes("1 second");
	yield* plants("bob", "blue");
	yield* passes("1 second");

	yield* plants("alice", "white");

	expect(yield* strangerSeesFlowers()).toStrictEqual(["white", "blue"]);
});

chalkboard.it(
	"the chalkboard shows every line of the last 15 minutes, even when there are 60",
	[guest("alice")],
	function* ({ draws, strangerSees }) {
		const pointCounts = Arr.range(2, 61);
		yield* Effect.forEach(pointCounts, (pointCount) => draws("alice", Arr.range(1, pointCount), { done: true }));

		expect(yield* strangerSees()).toStrictEqual(pointCounts.map((pointCount) => `a line of ${pointCount} points: live`).toReversed());
	},
);

chalkboard.it(
	"each visitor command records its tools, colours and counts on its span, counting drawn lines once rather than per save, and never recording text or creature names",
	[guest("alice"), guest("bob")],
	function* ({ draws, plants, recordedChalkSpans, recordedSpanValues, renamesCreature, runDueJobs, smudges, wipes, writes }) {
		const line = yield* draws("alice", [100, 120]);
		yield* draws("alice", [140, 160], { done: true, line });
		yield* writes("alice", "secret note from Lisbon");
		yield* runDueJobs();
		yield* wipes("bob", "secret note from Lisbon");
		yield* smudges("bob", [
			[100, 100],
			[140, 100],
		]);
		yield* plants("alice", "red");
		yield* renamesCreature("alice", "SecretName");

		yield* outcomes([
			[
				"started line (once for a two-piece line)",
				() => recordedChalkSpans("Chalk.startLine"),
				[{ "chalk.colour": "blue", "chalk.sheet": "ask-words", "chalk.strength": 3, "chalk.tool": "spray" }],
			],
			[
				"draw saves",
				() => recordedChalkSpans("Visitor.drawLines"),
				[
					{ "chalk.lines": 1, "chalk.lines.done": 0, "chalk.lines.started": 1 },
					{ "chalk.lines": 1, "chalk.lines.done": 1, "chalk.lines.started": 0 },
				],
			],
			["written text", () => recordedChalkSpans("Visitor.writeText"), [{ "chalk.colour": "blue", "chalk.sheet": "ask-words" }]],
			[
				"wipes",
				() => recordedChalkSpans("Visitor.wipe"),
				[
					{ "chalk.wiped_notes": 1, "chalk.wiper_paths": 0 },
					{ "chalk.sheets": "ask-words", "chalk.strengths": "2", "chalk.tools": "smudge", "chalk.wiped_notes": 0, "chalk.wiper_paths": 1 },
				],
			],
			["planted flower", () => recordedChalkSpans("Visitor.plantFlower"), [{ "chalk.petal.colours": "red", "chalk.petals": 1 }]],
			[
				"creature look",
				() => recordedChalkSpans("Visitor.changeLook"),
				[
					{
						"chalk.coat": "belly",
						"chalk.colour": "pink",
						"chalk.face": "wink",
						"chalk.hat": "top",
						"chalk.temperament": "loopy",
						"chalk.wings": "bat",
					},
				],
			],
			[
				"no visitor text or creature name in any span attribute",
				() => recordedSpanValues().pipe(Effect.map((values) => values.filter((value) => value.includes("Lisbon") || value.includes("SecretName")))),
				[],
			],
		]);
	},
);
