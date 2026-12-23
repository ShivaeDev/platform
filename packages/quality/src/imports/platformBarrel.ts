import type { SourceFile as Tree } from "@typescript/native/ast";
import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import { namedImports } from "#imports/named.ts";
import { isTestCode } from "#naming/testName.ts";
import type { Finding, RuleInputs } from "#rule.ts";

const BARREL = "@effect/platform-node";

function barrelFindings(file: string, tree: Tree): readonly Finding[] {
	const lines = Map.groupBy(
		namedImports(tree).filter(({ module }) => module === BARREL),
		({ line }) => line,
	);
	return [...lines].map(([line, imports]) => {
		const modules = imports.map(({ name }) => `\`import * as ${name} from "${BARREL}/${name}"\``);
		const message = `The ${BARREL} barrel loads optional integrations such as redis. Import module subpaths instead: ${modules.join("; ")}.`;
		return { file, line, message, subject: BARREL };
	});
}

// One name of the barrel loads every module of it.
export const platformBarrel = Effect.fn("Imports.platformBarrel")(function* (inputs: RuleInputs) {
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees(inputs.sources.filter((file) => !isTestCode(file.path) && file.text.includes(BARREL)));
	return [...trees].flatMap(([{ path }, tree]) => barrelFindings(path, tree));
});
