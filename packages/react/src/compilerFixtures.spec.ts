import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { compilerStory } from "#test/compilerStory.ts";

const COMPILER_TIMEOUT = 120_000;

compilerStory.it(
	"a developer who hands a hook the wrong thing reads in tsc's error what to pass",
	[],
	function* ({ tscSaysAbout }) {
		yield* outcomes([
			[
				"a query as a command",
				() => tscSaysAbout("useQueryAction"),
				expect.stringContaining(`is not assignable to type '"a bound query only reads: read it with useQuery, and pass a command here"'`),
			],
			[
				"a fixed value of no field",
				() => tscSaysAbout("useExtraFixed"),
				expect.stringContaining(`Type '"ada"' is not assignable to type '"is not a field of the command's payload"'`),
			],
			[
				"a rejection without an answer",
				() => tscSaysAbout("useActionUnhandled"),
				expect.stringContaining(`Property '"failures.SubtitleRejected"' is missing`),
			],
			[
				"a contract that no module of the app names",
				() => tscSaysAbout("useUnregistered"),
				expect.stringContaining(`is not assignable to type '"name this contract in a clientModule of the app"'`),
			],
		]);
	},
	COMPILER_TIMEOUT,
);
