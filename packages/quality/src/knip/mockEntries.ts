import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import { importTargets } from "#imports/importTargets.ts";
import { mockSites } from "#imports/mockSites.ts";
import type { RuleInputs } from "#rule.ts";

const REPLACES = /\bvi\s*\.\s*(?:mock|doMock)\b/u;

// A module that only a test replaces is in use, though nothing imports it.
export const mockEntries = Effect.fn("Knip.mockEntries")(function* (inputs: RuleInputs) {
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees(inputs.sources.filter(({ text }) => REPLACES.test(text)));
	const mocks = [...trees].flatMap(([{ path }, tree]) =>
		mockSites(tree).flatMap(({ method, specifier }) => (REPLACES.test(`vi.${method}`) ? [{ from: path, specifier }] : [])),
	);
	const targets = yield* importTargets(inputs.root, mocks);
	return targets.flatMap((target) => (target?.kind === "file" ? [target.path] : []));
});
