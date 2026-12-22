import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { coaches, hasRole, keptJournal, ruleForgotten, signedIn } from "#test/notes-app/traits.ts";

const people = [signedIn("alice", "bob", "carl"), keptJournal("alice", "Run 5k", "Slept badly"), keptJournal("carl", "Plan the week")];

notesApp.it(
	"alice's coach carl reads her journal and sees her next entry beside his own, all over one socket",
	[...people, coaches("carl", "alice")],
	function* ({ shown, socketsOpened, watches, writesJournal }) {
		yield* watches("carl", "journal", "alice");
		yield* watches("carl", "journal");

		yield* writesJournal("alice", "Run 10k");

		yield* outcomes([
			["alice's journal", () => shown("carl", "journal", "alice"), ["alice: Run 5k", "alice: Run 10k"]],
			["his own", () => shown("carl", "journal"), ["carl: Plan the week"]],
			["sockets opened", () => socketsOpened("carl"), 1],
		]);
	},
);

notesApp.it(
	"carl may neither write in alice's journal nor read the diary she keeps to herself, and bob, who does not coach her, may do nothing with either",
	[...people, coaches("carl", "alice")],
	function* ({ ended, reads, watches, writesJournal }) {
		yield* watches("bob", "journal", "alice");

		yield* outcomes([
			["carl writes", () => writesJournal("carl", "Skip the run", "alice"), "failed with not your client"],
			["carl reads the diary", () => reads("carl", "diary", "alice"), "failed with diary private"],
			["bob reads", () => reads("bob", "journal", "alice"), "failed with not your client"],
			["bob's open page", () => ended("bob", "journal", "alice"), ["failed with not your client"]],
			["bob writes", () => writesJournal("bob", "Skip the run", "alice"), "failed with not your client"],
			["alice's journal", () => reads("alice", "journal"), "alice: Run 5k"],
			["alice's diary", () => reads("alice", "diary"), "alice: Slept badly"],
		]);
	},
);

notesApp.it(
	"after carl stops being alice's coach, her next entry ends his view of her journal without showing it, and his own goes on",
	[...people, coaches("carl", "alice")],
	function* ({ ended, shown, unassigned, watches, writesJournal }) {
		yield* watches("carl", "journal", "alice");
		yield* watches("carl", "journal");

		yield* unassigned("carl", "alice");
		yield* writesJournal("alice", "Run 10k");
		yield* writesJournal("carl", "Rest day");

		yield* outcomes([
			["alice's journal", () => ended("carl", "journal", "alice"), ["alice: Run 5k", "failed with not your client"]],
			["his own", () => shown("carl", "journal"), ["carl: Plan the week", "carl: Rest day"]],
		]);
	},
);

notesApp.it(
	"after carl stops being alice's coach and nothing changes, his view of her journal ends at the next check and his own stays",
	[...people, coaches("carl", "alice")],
	function* ({ ended, revalidationPasses, shown, unassigned, watches }) {
		yield* watches("carl", "journal", "alice");
		yield* watches("carl", "journal");
		yield* unassigned("carl", "alice");

		yield* revalidationPasses();

		yield* outcomes([
			["alice's journal", () => ended("carl", "journal", "alice"), ["alice: Run 5k", "failed with not your client"]],
			["his own", () => shown("carl", "journal"), ["carl: Plan the week"]],
		]);
	},
);

notesApp.it("an app that forgot the rule for its coaches does not start and says which service is missing", [ruleForgotten], function* ({ startup }) {
	yield* outcomes([
		[
			"start",
			() => startup(),
			'A served module names a delegated subject whose rule is the service "@shivaedev/server/test/notes-app/CoachDelegation", and the host\'s services do not provide it. Add the Layer of the service defined with id "@shivaedev/server/test/notes-app/CoachDelegation" to the host\'s services.',
		],
	]);
});

notesApp.it(
	"olivia, who may edit every account, renames bob's; alice may not, and olivia's view of bob ends at the next check after she loses the permission",
	[signedIn("alice", "bob", "olivia"), hasRole("olivia", "owner")],
	function* ({ ended, reads, renames, revalidationPasses, roleBecomes, watches }) {
		yield* outcomes([
			["olivia renames bob's", () => renames("olivia", "Bob's plans", "bob"), "renamed"],
			["alice renames bob's", () => renames("alice", "Taken over", "bob"), "failed with not your account"],
			["bob's title", () => reads("bob", "title"), "bob's title is Bob's plans"],
		]);
		yield* watches("olivia", "title", "bob");
		yield* roleBecomes("olivia", "member");

		yield* revalidationPasses();

		yield* outcomes([
			["olivia's view of bob", () => ended("olivia", "title", "bob"), ["bob's title is Bob's plans", "failed with not your account"]],
		]);
	},
);
