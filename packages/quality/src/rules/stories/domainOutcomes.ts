import {
	isBindingElement,
	isElementAccessExpression,
	isIdentifier,
	isPropertyAccessExpression,
	isPropertyAssignment,
	isStringLiteral,
	isStringLiteralLikeNode,
	isVariableDeclaration,
	type Node,
	type PropertyAssignment,
	type SourceFile,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { Effect } from "effect";
import { findingAt } from "#compiler/programFiles.ts";
import { defineRule } from "#rule.ts";
import { internalValue, shapeModule } from "#rules/stories/outcomeShapes.ts";
import { storySources } from "#rules/stories/sources.ts";
import { storyProgram } from "#storyProgram.ts";
import { importBindings } from "#ts7/rules/stories/importBindings.ts";
import { memberName, nodesWhere, unwrapped } from "#ts7/rules/stories/syntax.ts";

const MESSAGE =
	'Uses an Exit, Cause or Result value or reads an internal outcome tag in a story. Have the kit\'s verb or readout return the outcome in the domain\'s words, such as "unauthorized" or "rolled back", and expect that; build failing inputs in a kit trait.';

const OUTCOME_TAGS = new Set(["Failure", "Success"]);

function outcomeTag(node: PropertyAssignment): boolean {
	const name = isIdentifier(node.name) || isStringLiteral(node.name) ? node.name.text : undefined;
	const value = unwrapped(node.initializer);
	return name === "_tag" && isStringLiteralLikeNode(value) && OUTCOME_TAGS.has(value.text);
}

function shapeReads(source: SourceFile, checker: Checker): readonly Node[] {
	const bindings = importBindings(source);
	return nodesWhere(
		source,
		(node) =>
			((isPropertyAccessExpression(node) || isElementAccessExpression(node))
				&& (shapeModule(node.expression, bindings) || (memberName(node) === "_tag" && internalValue(node.expression, bindings, checker))))
			|| (isBindingElement(node)
				&& (node.propertyName ?? node.name)?.getText(source) === "_tag"
				&& isVariableDeclaration(node.parent.parent)
				&& node.parent.parent.initializer !== undefined
				&& internalValue(node.parent.parent.initializer, bindings, checker))
			|| (isPropertyAssignment(node) && outcomeTag(node)),
	);
}

export const domainOutcomes = defineRule({
	check: (inputs) =>
		Effect.gen(function* () {
			const stories = yield* storySources(inputs);
			const { checker, trees } = yield* storyProgram(inputs);
			return stories.flatMap((file) => {
				const source = trees.get(file.path);
				return source === undefined ? [] : shapeReads(source, checker).map((node) => findingAt({ path: file.path, tree: source }, node, MESSAGE));
			});
		}),
	description: "Story verbs and readouts return outcomes in the domain's words, not Exit, Cause or Result shapes or their internal tag reads.",
	id: "tests/domain-outcomes",
});
