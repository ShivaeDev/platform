import {
	type CallExpression,
	type Expression,
	isCallExpression,
	isElementAccessExpression,
	isIdentifier,
	isPropertyAccessExpression,
	isVariableDeclaration,
	isVariableDeclarationList,
	type Node,
	NodeFlags,
	type SourceFile as Tree,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { Effect } from "effect";
import { symbolAt, valueAt } from "#compiler/symbols.ts";
import { defineRule } from "#rule.ts";
import { storySources } from "#rules/stories/sources.ts";
import { storyProgram } from "#storyProgram.ts";
import { memberName, nodesWhere, numericValue, syntaxFindings, unwrapped } from "#ts7/rules/stories/syntax.ts";

const MESSAGE =
	'Passes a numeric literal or a matcher-only spec-local numeric const to toBe or toHaveLength. Assert the observed items, write the literal where accepted (zero or a process exitCode), or derive the value from the story\'s inputs. For HTTP statuses, import * as HttpStatus from "effect/http/HttpStatus" and use HttpStatus.fromLiteral("NotFound"), for example.';

function matcherCall(node: Node): node is CallExpression {
	return isCallExpression(node) && ["toBe", "toHaveLength"].includes(memberName(node.expression) ?? "");
}

function matcherAliases(tree: Tree, checker: Checker): ReadonlySet<Node> {
	const constants = nodesWhere(tree, isVariableDeclaration).filter(
		({ initializer, name, parent }) =>
			isIdentifier(name)
			&& isVariableDeclarationList(parent)
			&& (parent.flags & NodeFlags.Const) !== 0
			&& initializer !== undefined
			&& numericValue(initializer) !== undefined,
	);
	const names = constants.length === 0 ? [] : nodesWhere(tree, isIdentifier);
	return new Set(
		constants.flatMap(({ name }) => {
			const constant = symbolAt(checker, name);
			const uses = names.filter((node) => node !== name && node.text === name.getText() && valueAt(checker, node) === constant);
			return uses.every((use) => matcherCall(use.parent) && use.parent.arguments.includes(use)) ? uses.map((use) => use.parent) : [];
		}),
	);
}

function exitCodeSubject(expression: Expression): boolean {
	const value = unwrapped(expression);
	if (!(isPropertyAccessExpression(value) || isElementAccessExpression(value))) {
		return false;
	}
	let root = unwrapped(value.expression);
	while ((isPropertyAccessExpression(root) || isElementAccessExpression(root)) && memberName(root) === "not") {
		root = unwrapped(root.expression);
	}
	if (!isCallExpression(root)) {
		return false;
	}
	const callee = unwrapped(root.expression);
	const receiver = isPropertyAccessExpression(callee) ? unwrapped(callee.expression) : callee;
	const expect = isIdentifier(receiver) && receiver.text === "expect" && (receiver === callee || memberName(callee) === "soft");
	const argument = root.arguments[0];
	if (!expect || argument === undefined) {
		return false;
	}
	const subject = unwrapped(argument);
	return (isIdentifier(subject) ? subject.text : memberName(subject)) === "exitCode";
}

function numericAssertion(node: Node): boolean {
	return (
		matcherCall(node)
		&& !exitCodeSubject(node.expression)
		&& node.arguments.some((argument) => {
			const value = numericValue(argument);
			return value !== undefined && value !== 0;
		})
	);
}

export const namedValues = defineRule({
	check: Effect.fn("Stories.check")(function* (inputs) {
		const { checker } = yield* storyProgram(inputs);
		return yield* syntaxFindings(
			yield* storySources(inputs),
			(tree) => {
				const aliases = matcherAliases(tree, checker);
				return nodesWhere(tree, (node) => numericAssertion(node) || aliases.has(node));
			},
			MESSAGE,
		);
	}),
	description: "Stories assert observed items or named values instead of bare counts and numbers.",
	id: "tests/named-values",
});
