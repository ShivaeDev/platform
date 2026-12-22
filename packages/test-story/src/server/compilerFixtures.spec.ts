import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { compilerStory } from "#test/compilerStory.ts";

const COMPILER_TIMEOUT = 60_000;

compilerStory.it(
	"the compiler names the service that a kit's layer does not provide and the verb that two kits share",
	[],
	function* ({ compile, diagnostics, output }) {
		yield* compile();

		yield* outcomes([
			["effect creation", () => diagnostics("effectCreate"), expect.stringContaining("Layer<PgBoss")],
			["generator creation with after", () => diagnostics("missingLayer"), expect.stringContaining("Layer<PgBoss")],
			["no unrelated after error", () => output(), expect.not.stringContaining("'after' does not exist")],
			["partial layer", () => diagnostics("partialLayer"), expect.stringContaining("Type 'PgBoss' is not assignable to type 'Ledger'")],
			["duplicate verbs", () => diagnostics("duplicateVerbs"), expect.stringContaining('"Cannot compose story kits: duplicate verb names": "read"')],
		]);
	},
	COMPILER_TIMEOUT,
);
