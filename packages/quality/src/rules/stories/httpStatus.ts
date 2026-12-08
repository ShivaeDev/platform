import * as HttpStatus from "effect/http/HttpStatus";
import ts from "typescript";
import { defineRule } from "#rule.ts";
import { memberName, nodesWhere, numericValue, syntaxFindings, unwrapped } from "#rules/stories/syntax.ts";

const MESSAGE =
	"Branches on an HTTP error status. Handle the typed domain error here. An HTTP adapter that translates transport statuses into domain errors is the one place for this branch, and it takes an exception that says so.";

const COMPARISONS = new Set([
	ts.SyntaxKind.EqualsEqualsToken,
	ts.SyntaxKind.EqualsEqualsEqualsToken,
	ts.SyntaxKind.ExclamationEqualsToken,
	ts.SyntaxKind.ExclamationEqualsEqualsToken,
	ts.SyntaxKind.LessThanToken,
	ts.SyntaxKind.LessThanEqualsToken,
	ts.SyntaxKind.GreaterThanToken,
	ts.SyntaxKind.GreaterThanEqualsToken,
]);

function isErrorStatus(node: ts.Expression): boolean {
	const value = unwrapped(node);
	const literal =
		ts.isCallExpression(value)
		&& ts.isPropertyAccessExpression(value.expression)
		&& ts.isIdentifier(value.expression.expression)
		&& value.expression.expression.text === "HttpStatus"
		&& value.expression.name.text === "fromLiteral"
			? value.arguments[0]
			: undefined;
	const number: unknown =
		literal !== undefined && ts.isStringLiteralLike(literal) ? Reflect.apply(HttpStatus.fromLiteral, undefined, [literal.text]) : numericValue(value);
	return typeof number === "number" && number >= 400 && number <= 599;
}

function statusBranch(node: ts.Node): boolean {
	if (ts.isBinaryExpression(node) && COMPARISONS.has(node.operatorToken.kind)) {
		return (memberName(node.left) === "status" && isErrorStatus(node.right)) || (memberName(node.right) === "status" && isErrorStatus(node.left));
	}
	if (ts.isCaseClause(node) && isErrorStatus(node.expression) && ts.isCaseBlock(node.parent) && ts.isSwitchStatement(node.parent.parent)) {
		return memberName(node.parent.parent.expression) === "status";
	}
	if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === "includes") {
		const receiver = unwrapped(node.expression.expression);
		return (
			ts.isArrayLiteralExpression(receiver)
			&& receiver.elements.some(isErrorStatus)
			&& node.arguments.some((argument) => memberName(argument) === "status")
		);
	}
	return false;
}

export const httpStatus = defineRule({
	check: ({ sources }) => sources.flatMap((file) => syntaxFindings(file, (source) => nodesWhere(source, statusBranch), MESSAGE)),
	description: "HTTP status numbers belong at the repository's HTTP edge; domain code handles typed errors.",
	id: "boundaries/http-status",
});
