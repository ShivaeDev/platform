import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesOnPostgres } from "#test/notes/postgresStory.ts";
import { has, isAdmin, note, opens } from "#test/notes/traits.ts";

const milk = has("alice", note("Buy milk"));

notesOnPostgres.it(
	"alice's page shows what her phone saves through another host and what a worker does to her notes",
	[milk, opens("alice", "/")],
	function* ({ alice, alicesPhone, theWorker }) {
		yield* alicesPhone.adds("Pay rent");
		yield* outcomes([["after her phone", () => alice.list(), ["Buy milk in Home", "Pay rent in Home"]]]);
		yield* theWorker.renames(1, "Buy oat milk");
		yield* outcomes([["after the worker", () => alice.list(), ["Buy oat milk in Home", "Pay rent in Home"]]]);
	},
);

notesOnPostgres.it(
	"one save reaches both the person whose note it is and the admin who reads everybody's",
	[milk, has("bob", note("Plan the party")), isAdmin("bob"), opens("alice", "/"), opens("bob", "/everything")],
	function* ({ alice, alicesPhone, bob }) {
		yield* alicesPhone.saves(1, { title: "Buy oat milk" });

		yield* outcomes([
			["alice", () => alice.list(), ["Buy oat milk in Home"]],
			["bob", () => bob.list(), ["Buy oat milk", "Plan the party"]],
		]);
	},
);
