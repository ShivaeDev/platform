import { expect } from "vitest";
import { compilerStory } from "#test/compilerStory.ts";

const COMPILER_TIMEOUT = 120_000;

compilerStory.it(
	"a developer who hands a hook the wrong thing reads in tsc's error what to pass",
	[],
	function* ({ tscSaysAbout }) {
		expect(yield* tscSaysAbout("useQueryAction")).toContain(
			`is not assignable to type '"a bound query only reads: read it with useQuery, and pass a command here"'`,
		);
		expect(yield* tscSaysAbout("useExtraFixed")).toContain(`Type '"ada"' is not assignable to type '"is not a field of the command's payload"'`);
		expect(yield* tscSaysAbout("useActionUnhandled")).toContain(`Property '"failures.SubtitleRejected"' is missing`);
	},
	COMPILER_TIMEOUT,
);
