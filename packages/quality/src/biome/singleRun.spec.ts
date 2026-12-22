import { biomeReports } from "#test/biomeReports.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { assertThat } from "#testing/assertThat.ts";

biomeReports.it(
	"a full lint of a repository without adapters starts Biome once for all its rules",
	[],
	function* ({ biomeCommands, lintsInFull }) {
		yield* lintsInFull();

		yield* assertThat(yield* biomeCommands(), (actual) => actual.toEqual(["check"]));
	},
	CLI_TIMEOUT,
);
