import { type Expression, type Identifier, isAccessExpression, isCallExpression, isIdentifier } from "@typescript/native/ast";
import { unwrapped } from "#ts7/rules/stories/syntax.ts";

// The name a chain of calls and members starts from: `orders` in `orders.it.only("ships")`.
export function rootName(expression: Expression): Identifier | undefined {
	const value = unwrapped(expression);
	if (isCallExpression(value) || isAccessExpression(value)) {
		return rootName(value.expression);
	}
	return isIdentifier(value) ? value : undefined;
}
