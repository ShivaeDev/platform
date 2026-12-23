import { type Expression, isCallExpression, isPropertyAccessExpression } from "typescript/ast";

// The `yield* order()` of `expect((yield* order()).lines).not.toContain("tea")`.
export function checkSubject(check: Expression): Expression | undefined {
	if (isCallExpression(check) && check.expression.getText() === "expect") {
		return check.arguments[0];
	}
	return isCallExpression(check) || isPropertyAccessExpression(check) ? checkSubject(check.expression) : undefined;
}
