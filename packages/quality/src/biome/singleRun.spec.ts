import { expect } from "vitest";
import { biomeReports } from "#test/biomeReports.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";

biomeReports.it(
	"a full lint of a repository without adapters starts Biome once for all its rules",
	[],
	function* ({ biomeCommands, lintsInFull }) {
		yield* lintsInFull();

		expect(yield* biomeCommands()).toStrictEqual(["check"]);
	},
	CLI_TIMEOUT,
);
