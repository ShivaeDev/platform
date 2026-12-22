import { expect } from "vitest";
import { definedModulesHost } from "#test/defined-modules/story.ts";

definedModulesHost.it(
	"an operation reads the owned models of the app's repositories, with their tables and owner columns, and not the unowned one",
	[],
	function* ({ ownedModels }) {
		expect(yield* ownedModels()).toStrictEqual([
			{ column: "owner_id", table: "notebooks" },
			{ column: "user_id", table: "reminders" },
		]);
	},
);
