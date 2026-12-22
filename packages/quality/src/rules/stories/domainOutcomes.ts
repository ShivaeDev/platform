import {
	type Expression,
	isBlock,
	isIdentifier,
	isPropertyAccessExpression,
	isPropertyAssignment,
	isVariableStatement,
	type Node,
	type SourceFile,
} from "@typescript/native/ast";
import { Effect } from "effect";
import { defineRule } from "#rule.ts";
import { type ImportBindings, importBindings } from "#rules/stories/importBindings.ts";
import { storySources } from "#rules/stories/sources.ts";
import { nodesWhere, syntaxFindings, unwrapped } from "#rules/stories/syntax.ts";

const MESSAGE =
	'Uses an Exit, Cause or Result value or reads an internal outcome tag in a story. Have the kit\'s verb or readout return the outcome in the domain\'s words, such as "unauthorized" or "rolled back", and expect that; build failing inputs in a kit trait.';

const OUTCOME_TAG = /^_tag: "(?:Failure|Success)"$/u;
const SHAPES = new Set(["Exit", "Cause", "Result"]);
// The `Effect.exit(…)` or `….pipe(Effect.exit)` that a value is read from.
const SETTLED = /^(?:yield\*\s*)?Effect\.(?:exit|result)\(|\bEffect\.(?:exit|result),?\s*\)$/u;

function shapeModule(node: Expression, bindings: ImportBindings): boolean {
	const binding = isIdentifier(node) ? bindings.get(node.text) : undefined;
	return binding?.module === "effect" && SHAPES.has(binding.imported);
}

function initializerOf(name: string, from: Node | undefined): Expression | undefined {
	if (from === undefined) {
		return undefined;
	}
	const declared = isBlock(from)
		? from.statements.filter(isVariableStatement).flatMap((statement) => [...statement.declarationList.declarations])
		: [];
	return declared.find((declaration) => declaration.name.getText() === name)?.initializer ?? initializerOf(name, from.parent);
}

function readsShape(node: Node, bindings: ImportBindings): boolean {
	if (isPropertyAssignment(node)) {
		return OUTCOME_TAG.test(node.getText());
	}
	if (!isPropertyAccessExpression(node)) {
		return false;
	}
	const { expression, name } = node;
	const value = initializerOf(expression.getText(), node) ?? unwrapped(expression);
	return shapeModule(expression, bindings) || (name.text === "_tag" && SETTLED.test(value.getText()));
}

function shapeReads(source: SourceFile): readonly Node[] {
	const bindings = importBindings(source);
	return nodesWhere(source, (node) => readsShape(node, bindings));
}

export const domainOutcomes = defineRule({
	check: (inputs) => Effect.flatMap(storySources(inputs), (stories) => syntaxFindings(stories, shapeReads, MESSAGE)),
	description: "Story verbs and readouts return outcomes in the domain's words, not Exit, Cause or Result shapes or their internal tag reads.",
	id: "tests/domain-outcomes",
});
