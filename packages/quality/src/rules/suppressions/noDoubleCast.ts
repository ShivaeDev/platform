import { Effect } from "effect";
import { isAsExpression, isTypeAssertion, type Node, SyntaxKind, type SourceFile as Tree } from "typescript/ast";
import { findingAt } from "#compiler/programFiles.ts";
import { Compiler } from "#compiler/service.ts";
import { defineRule, type Finding, type RuleInputs } from "#rule.ts";
import { packageFindings } from "#rules/packageFindings.ts";
import { importBindings } from "#rules/stories/importBindings.ts";
import { nodesWhere, unparenthesized } from "#rules/stories/syntax.ts";
import { hiddenCast } from "#rules/suppressions/hiddenCast.ts";
import { skipsUnsafeFolder, unsafeFindings } from "#rules/unsafeFindings.ts";

const BRIDGES: ReadonlyMap<SyntaxKind, string> = new Map([
	[SyntaxKind.UnknownKeyword, "unknown"],
	[SyntaxKind.AnyKeyword, "any"],
	[SyntaxKind.NeverKeyword, "never"],
]);

function bridgeOf(node: Node): string | undefined {
	if (!(isAsExpression(node) || isTypeAssertion(node))) {
		return undefined;
	}
	const inner = unparenthesized(node.expression);
	return isAsExpression(inner) || isTypeAssertion(inner) ? BRIDGES.get(inner.type.kind) : undefined;
}

function castsIn(path: string, tree: Tree, hidden: boolean): readonly Finding[] {
	const bindings = importBindings(tree);
	return nodesWhere(tree, () => true).flatMap((node): readonly Finding[] => {
		const bridge = bridgeOf(node);
		if (bridge !== undefined) {
			const message = `Casts through "${bridge}" to reach a type the value does not have. Narrow the value with Predicate.hasProperty, or add the field to its Schema and decode it.`;
			return [findingAt({ path, tree }, node, message)];
		}
		const message = hidden ? hiddenCast(node, bindings) : undefined;
		return message === undefined ? [] : [{ ...findingAt({ path, tree }, node, message), unsafe: true }];
	});
}

const casts = Effect.fn("NoDoubleCast.casts")(function* (inputs: RuleInputs) {
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees(inputs.sources);
	return [...trees].flatMap(([{ path }, tree]) => castsIn(path, tree, !skipsUnsafeFolder(inputs, path)));
});

export const noDoubleCast = defineRule({
	check: casts,
	deepHalf: { check: (inputs) => Effect.map(packageFindings(inputs, "suppressions/no-double-cast"), unsafeFindings), name: "typed half" },
	description:
		"Decode unknown values with Schema.decodeUnknownEffect and SQL rows with readSql(Row) instead of casting.\n\nCheck declared overload returns and preserve Context service types and readonly native fields; writes on an object just built with new, before anything else can see it, are construction. Reports double casts everywhere and hidden casts outside adapters/ and test-support/.",
	id: "suppressions/no-double-cast",
	registrable: false,
});
