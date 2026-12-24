import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { usageStory } from "#test/usageStory.ts";

usageStory.it(
	"the host counts for each person which operations they used and what the app counts itself, and a refused call counts for nobody",
	[],
	function* ({ countedFor, countedInAll, opensInvoice, prints, strangerPrints }) {
		const refused = yield* strangerPrints();
		yield* prints("Bob");
		yield* prints("Bob");
		yield* opensInvoice("Bob");
		yield* prints("Otto");

		yield* outcomes([
			["the stranger", refused, true],
			[
				"Bob",
				() => countedFor("Bob"),
				[
					{ amount: 4, name: "Pages printed" },
					{ amount: 1, name: "invoices.due" },
					{ amount: 2, name: "invoices.print" },
				],
			],
			[
				"everybody, the whole day first",
				() => countedInAll(),
				[
					{ amount: 4, name: "", people: 2 },
					{ amount: 6, name: "Pages printed", people: 2 },
					{ amount: 1, name: "invoices.due", people: 1 },
					{ amount: 3, name: "invoices.print", people: 2 },
				],
			],
		]);
	},
);

usageStory.it(
	"what a person used leaves with their account, and after 90 days in any case, while the numbers of the day stay",
	[],
	function* ({ countedFor, countedInAll, daysPass, deletes, joinsAndPrints, prints }) {
		yield* prints("Bob");
		yield* prints("Otto");
		yield* deletes("Ada", "Bob");
		const afterDeletion = yield* countedFor("Bob");
		yield* daysPass(90);
		yield* joinsAndPrints("Nina");

		yield* outcomes([
			["Bob, whose account is gone", afterDeletion, []],
			["Otto, 90 days later", () => countedFor("Otto"), []],
			[
				"everybody",
				() => countedInAll(),
				[
					{ amount: 3, name: "", people: 2 },
					{ amount: 6, name: "Pages printed", people: 2 },
					{ amount: 3, name: "invoices.print", people: 2 },
				],
			],
		]);
	},
);

usageStory.it(
	"a guest counts nowhere among the people and what they use, and only the numbers that the app counts itself include them",
	[],
	function* ({ countedInAll, guestPrints, prints, readsOverviewDirectly }) {
		yield* prints("Otto");
		yield* guestPrints();

		yield* outcomes([
			[
				"everybody",
				() => countedInAll(),
				[
					{ amount: 1, name: "", people: 1 },
					{ amount: 4, name: "Pages printed", people: 1 },
					{ amount: 1, name: "invoices.print", people: 1 },
				],
			],
			[
				"the overview",
				() => readsOverviewDirectly("Ada"),
				{
					numbers: [{ amount: 4, people: [{ amount: 2, id: "otto" }] }],
					people: { month: 1, today: 1, week: 1 },
					signUps: { month: 4, week: 4 },
					users: [{ amount: 1, id: "otto" }],
				},
			],
		]);
	},
);
