import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { usageStory } from "#test/usageStory.ts";

usageStory.it(
	"Ada opens the admin area and reads who came, what they used and who used most of it and which phones ask, but not a refused stranger, and Bob's page shows the same for him",
	[],
	function* ({ figures, opensInvoice, opensPage, panel, phoneAsks, prints, strangerPrints }) {
		const refused = yield* strangerPrints();
		yield* prints("Bob");
		yield* prints("Bob");
		yield* opensInvoice("Bob");
		yield* prints("Otto");
		yield* phoneAsks();
		yield* opensPage("Ada", "/admin");

		yield* outcomes([
			["the stranger", refused, true],
			[
				"the numbers",
				() => figures("Ada"),
				expect.objectContaining({ "Last 7 days": "2", "Last 30 days": "2", "New in 7 days": "4", "People today": "2" }),
			],
			["today in the chart", () => panel("Ada", "People by day").pipe(Effect.map((days) => days.at(-1))), expect.stringContaining(": 2 people")],
			["what is used most", () => panel("Ada", "Used most"), ["Invoices, print3", "Invoices, due1"]],
			["who uses it most", () => panel("Ada", "Who uses it most"), ["Bob3", "Otto1"]],
			["the app's own number", () => panel("Ada", "Pages printed"), ["Bob4", "Otto2"]],
			["the phones", () => panel("Ada", "Phones"), ["Android 8, page of 2026-12-241"]],
		]);

		yield* opensPage("Ada", "/admin/users/bob");

		yield* outcomes([
			["Bob's numbers", () => figures("Ada"), expect.objectContaining({ "Active days": "1", "Pages printed": "4", Uses: "3" })],
			["what he used", () => panel("Ada", "By feature"), ["Invoices, print2", "Invoices, due1"]],
		]);
	},
);

usageStory.it(
	"Audrey, who may see the people but not what they do, reads Bob's page without his activity, and the server refuses her the overview",
	[],
	function* ({ figures, opensPage, panel, prints, readsOverviewDirectly }) {
		yield* prints("Bob");
		yield* opensPage("Audrey", "/admin/users/bob");

		yield* outcomes([
			["what Bob used", () => panel("Audrey", "By feature"), []],
			["the facts on his page", () => figures("Audrey").pipe(Effect.map(Object.keys)), ["Role", "Joined"]],
			["the overview", () => readsOverviewDirectly("Audrey"), "forbidden"],
		]);
	},
);
