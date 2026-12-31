import { Effect } from "effect";
import type { SourceFile as Tree } from "typescript/ast";
import { findingAt } from "#compiler/programFiles.ts";
import { Compiler } from "#compiler/service.ts";
import { defineRule, type Finding, type RuleInputs } from "#rule.ts";
import { packageFindings } from "#rules/packageFindings.ts";
import { importBindings } from "#rules/stories/importBindings.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";
import { hiddenCast } from "#rules/suppressions/hiddenCast.ts";
import { skipsUnsafeFolder, unsafeFindings } from "#rules/unsafeFindings.ts";

function castsIn(path: string, tree: Tree): readonly Finding[] {
	const bindings = importBindings(tree);
	return nodesWhere(tree, () => true).flatMap((node) => {
		const message = hiddenCast(node, bindings);
		return message === undefined ? [] : [findingAt({ path, tree }, node, message)];
	});
}

const casts = Effect.fn("HiddenCasts.casts")(function* (inputs: RuleInputs) {
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees(inputs.sources.filter(({ path }) => !skipsUnsafeFolder(inputs, path)));
	return [...trees].flatMap(([{ path }, tree]) => castsIn(path, tree));
});

export const hiddenCasts = defineRule({
	check: (inputs) => Effect.map(casts(inputs), unsafeFindings),
	deepHalf: { check: (inputs) => Effect.map(packageFindings(inputs, "suppressions/hidden-casts"), unsafeFindings), name: "typed half" },
	description:
		"Decode unknown values with Schema.decodeUnknownEffect and SQL rows with readSql(Row) instead of casting.\n\nCheck declared overload returns and preserve Context service types and readonly native fields; writes on an object just built with new, before anything else can see it, are construction. Biome's noUnsafeTypeAssertion reports what is written with `as`; this rule reports what takes a type without it, outside adapters/ and test-support/.",
	id: "suppressions/hidden-casts",
	registrable: false,
});
