import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { coaches, has, note, opens } from "#test/notes/traits.ts";

const coached = [has("bob", note("Run 5 km")), has("dora", note("Swim")), coaches("alice", "bob", "dora")];

notesApp.it(
	"in bob's diary his coach alice reads and writes what is his, inside it dora's what is hers, and everywhere else only her own",
	[has("alice", note("Buy milk")), ...coached, opens("bob", "/diary"), opens("alice", "/clients/bob")],
	function* ({ alice, bob }) {
		yield* outcomes([
			["bob's diary", () => alice.region("Diary"), "Run 5 km"],
			["dora's, opened inside it", () => alice.region("Dora's diary"), "Swim"],
			["her own beside it", () => alice.region("Beside your own"), "Buy milk"],
			["who is signed in, asked inside it", () => alice.region("Signed in as"), "alice"],
		]);

		yield* alice.types("New entry", "Rest a day");
		yield* alice.presses("Write it down");

		yield* outcomes([
			["bob's diary, seen by bob", () => bob.region("Diary"), "Run 5 km, Rest a day"],
			["bob's diary, seen by alice", () => alice.region("Diary"), "Run 5 km, Rest a day"],
			["dora's, opened inside it", () => alice.region("Dora's diary"), "Swim"],
			["her own beside it", () => alice.region("Beside your own"), "Buy milk"],
		]);

		yield* alice.follows("Your diary");
		yield* alice.types("New entry", "Call mum");
		yield* alice.presses("Write it down");

		yield* outcomes([
			["her own diary", () => alice.region("Diary"), "Buy milk, Call mum"],
			["bob's diary, seen by bob", () => bob.region("Diary"), "Run 5 km, Rest a day"],
		]);
	},
);

notesApp.it(
	"once bob has ended the coaching, his next entry takes his diary off alice's page and off her device, also after a reload without signal",
	[...coached, opens("bob", "/diary"), opens("alice", "/clients/bob")],
	function* ({ alice, bob, theServer }) {
		yield* alice.waits("1 second");
		yield* theServer.stopsCoaching("alice");
		yield* bob.types("New entry", "Rest a day");
		yield* bob.presses("Write it down");
		yield* alice.waits("1 second");

		yield* outcomes([
			["her open page", () => alice.region("Opened"), expect.stringContaining("You are not their coach.")],
			["on her device", () => alice.notesOnTheDevice(), { alice: [] }],
		]);

		yield* alice.losesTheConnection();
		yield* alice.reloads();
		yield* outcomes([["without signal", () => alice.region("Opened"), "Loading…"]]);
	},
);

notesApp.it(
	"when alice picks bob instead of dora, nothing of dora's stands under his name while his is on its way, nor what alice began to write for her",
	[...coached, opens("alice", "/clients/dora")],
	function* ({ alice, theServer }) {
		yield* alice.types("New entry", "Rest a day");
		yield* theServer.holdsNext("list");

		yield* alice.presses("Look at bob");

		expect(yield* alice.region("Opened")).toBe("Loading…");
		yield* theServer.letsGo("list");
		yield* outcomes([
			["bob's diary", () => alice.region("Diary"), "Run 5 km"],
			["new entry for bob", () => alice.field("New entry"), ""],
		]);
	},
);
