import { type Expression, isCallExpression, isPropertyAccessExpression, isVariableDeclaration } from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { declarationOf, resolvedValue } from "#ts7/serviceModelSyntax.ts";

export function contextPick(checker: Checker, callee: Expression): boolean {
	const declaration = declarationOf(checker, isPropertyAccessExpression(callee) ? callee.name : callee);
	return (
		declaration !== undefined
		&& isVariableDeclaration(declaration)
		&& declaration.name.getText() === "pick"
		&& /\/effect\/(?:src|dist(?:\/dts)?)\/Context\.(?:d\.)?ts$/u.test(declaration.getSourceFile().fileName.replaceAll("\\", "/"))
	);
}

function middlewareMember(expression: Expression): boolean {
	return isPropertyAccessExpression(expression) && expression.name.text === "middleware";
}

export function middlewareCall(checker: Checker, callee: Expression): boolean {
	if (middlewareMember(callee)) {
		return true;
	}
	const value = resolvedValue(checker, callee);
	return (
		isCallExpression(value)
		&& isPropertyAccessExpression(value.expression)
		&& value.expression.name.text === "bind"
		&& middlewareMember(value.expression.expression)
	);
}
