import { type Expression, isCallExpression, isYieldExpression, type Node } from "typescript/ast";
import type { Checker } from "typescript/sync";
import { boundaryReference } from "#rules/effect/boundaryReference.ts";
import { resolvedValue } from "#serviceModelSyntax.ts";

const BUILDERS = /^effect[./]Layer\.build(?:WithScope)?$/u;
const MERGE = /^effect[./]Context\.merge$/u;

export function composedContext(checker: Checker, environment: Expression, seen = new Set<Node>()): boolean {
	const value = resolvedValue(checker, environment);
	const acquisition = isYieldExpression(value) ? value.expression : value;
	if (seen.has(value) || acquisition === undefined || !isCallExpression(acquisition)) {
		return false;
	}
	seen.add(value);
	const reference = boundaryReference(checker, acquisition.expression) ?? "";
	return BUILDERS.test(reference) || (MERGE.test(reference) && acquisition.arguments.some((argument) => composedContext(checker, argument, seen)));
}
