import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { sharedFlat } from "#test/app/ownedDataTraits.ts";
import { app, signedIn } from "#test/app/story.ts";

const onTheList = Effect.gen(function* () {
	return yield* (yield* SqlClient.SqlClient)`select id, added_by is null as "writerGone" from flat_items order by id`;
});

app.it(
	"what belongs to a flat stays when alice deletes her account, and only her membership is in her copy and goes",
	[signedIn("alice", "bob"), sharedFlat],
	function* ({ checksCoverage, copyLinkOf, erases, gainsRepository, opensCopyLink, ownersIn }) {
		yield* gainsRepository("flatItems");
		const { text } = yield* Effect.flatMap(copyLinkOf("alice"), opensCopyLink);

		yield* outcomes([
			["check", () => checksCoverage(), "covered"],
			[
				"the flat's tables in her copy",
				[...text.matchAll(/"table":"(?<name>\w+)"/gu)].flatMap(([, name = ""]) => (name.startsWith("flat") ? [name] : [])),
				["flat_members"],
			],
			["erase", () => erases("alice"), "erased"],
			[
				"the list",
				() => onTheList,
				[
					{ id: 1, writerGone: false },
					{ id: 2, writerGone: false },
				],
			],
			["members", () => ownersIn("flat_members"), { "flat_members": ["bob"] }],
		]);
	},
);

app.it(
	"a screen that shows alice's name hears that she deleted her account, though nothing of the flat itself was announced",
	[signedIn("alice", "bob"), sharedFlat],
	function* ({ gainsRepository, removes, watchesNames }) {
		yield* gainsRepository("flatItems");
		const shown = yield* watchesNames("alice", "bob");
		yield* outcomes([
			["the names", () => shown, ["alice", "bob"]],
			["alice's deletion", () => removes("alice"), "deleted"],
			["the names on the open screen", () => shown, ["nobody by that id", "bob"]],
		]);
	},
);
