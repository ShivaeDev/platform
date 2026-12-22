import {
	type Expression,
	isArrayLiteralExpression,
	isBinaryExpression,
	isCallExpression,
	isCaseBlock,
	isCaseClause,
	isIdentifier,
	isPropertyAccessExpression,
	isStringLiteralLikeNode,
	isSwitchStatement,
	type Node,
	SyntaxKind,
} from "@typescript/native/ast";
import * as HttpStatus from "effect/http/HttpStatus";
import { defineRule } from "#rule.ts";
import { memberName, nodesWhere, numericValue, syntaxFindings, unwrapped } from "#ts7/rules/stories/syntax.ts";

const MESSAGE =
	"Branches on an HTTP error status. Handle the typed domain error here. An HTTP adapter that translates transport statuses into domain errors is the one place for this branch, and it takes an exception that says so.";

const COMPARISONS = new Set([
	SyntaxKind.EqualsEqualsToken,
	SyntaxKind.EqualsEqualsEqualsToken,
	SyntaxKind.ExclamationEqualsToken,
	SyntaxKind.ExclamationEqualsEqualsToken,
	SyntaxKind.LessThanToken,
	SyntaxKind.LessThanEqualsToken,
	SyntaxKind.GreaterThanToken,
	SyntaxKind.GreaterThanEqualsToken,
]);

function isErrorStatus(node: Expression): boolean {
	const value = unwrapped(node);
	const literal =
		isCallExpression(value)
		&& isPropertyAccessExpression(value.expression)
		&& isIdentifier(value.expression.expression)
		&& value.expression.expression.text === "HttpStatus"
		&& value.expression.name.text === "fromLiteral"
			? value.arguments[0]
			: undefined;
	const number: unknown =
		literal !== undefined && isStringLiteralLikeNode(literal)
			? Reflect.apply(HttpStatus.fromLiteral, undefined, [literal.text])
			: numericValue(value);
	return typeof number === "number" && number >= 400 && number <= 599;
}

function statusBranch(node: Node): boolean {
	if (isBinaryExpression(node) && COMPARISONS.has(node.operatorToken.kind)) {
		return (memberName(node.left) === "status" && isErrorStatus(node.right)) || (memberName(node.right) === "status" && isErrorStatus(node.left));
	}
	if (isCaseClause(node) && isErrorStatus(node.expression) && isCaseBlock(node.parent) && isSwitchStatement(node.parent.parent)) {
		return memberName(node.parent.parent.expression) === "status";
	}
	if (isCallExpression(node) && isPropertyAccessExpression(node.expression) && node.expression.name.text === "includes") {
		const receiver = unwrapped(node.expression.expression);
		return (
			isArrayLiteralExpression(receiver)
			&& receiver.elements.some(isErrorStatus)
			&& node.arguments.some((argument) => memberName(argument) === "status")
		);
	}
	return false;
}

export const httpStatus = defineRule({
	check: ({ sources }) =>
		syntaxFindings(
			sources.filter((file) => file.text.includes("status")),
			(source) => nodesWhere(source, statusBranch),
			MESSAGE,
		),
	description: "HTTP status numbers belong at the repository's HTTP edge; domain code handles typed errors.",
	id: "boundaries/http-status",
});
