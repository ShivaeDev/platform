import {
	type Expression,
	isArrayLiteralExpression,
	isBinaryExpression,
	isCallExpression,
	isCaseClause,
	isPropertyAccessExpression,
	isSwitchStatement,
	type Node,
} from "@typescript/native/ast";
import * as HttpStatus from "effect/http/HttpStatus";
import { defineRule } from "#rule.ts";
import { memberName, nodesWhere, numericValue, syntaxFindings } from "#rules/stories/syntax.ts";

const MESSAGE =
	"Branches on an HTTP error status. Handle the typed domain error here. An HTTP adapter that translates transport statuses into domain errors is the one place for this branch, and it takes an exception that says so.";

const COMPARISON = /^(?:[=!]==?|[<>]=?)$/u;
const NAMED = /^HttpStatus\.fromLiteral\("(?<name>\w+)"\)$/u;

function isErrorStatus(node: Expression): boolean {
	const name = NAMED.exec(node.getText())?.groups?.name;
	const number = name === undefined ? numericValue(node) : Reflect.apply(HttpStatus.fromLiteral, undefined, [name]);
	return typeof number === "number" && number >= 400 && number < 600;
}

function isStatus(node: Expression | undefined): boolean {
	return node !== undefined && memberName(node) === "status";
}

function statusBranch(node: Node): boolean {
	if (isBinaryExpression(node)) {
		return COMPARISON.test(node.operatorToken.getText()) && isStatus(node.left) && isErrorStatus(node.right);
	}
	if (isCaseClause(node)) {
		const statement = node.parent.parent;
		return isSwitchStatement(statement) && isStatus(statement.expression) && isErrorStatus(node.expression);
	}
	return (
		isCallExpression(node)
		&& isPropertyAccessExpression(node.expression)
		&& isArrayLiteralExpression(node.expression.expression)
		&& isStatus(node.arguments[0])
		&& node.expression.expression.elements.some(isErrorStatus)
	);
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
