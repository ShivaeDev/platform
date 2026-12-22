import { type CallExpression, isIdentifier, isPropertyAccessExpression, type NewExpression } from "@typescript/native/ast";
import { unwrapped } from "#rules/stories/syntax.ts";

// What a call names in the file, such as "Effect.sleep" or "setTimeout".
export function calledName({ expression }: CallExpression | NewExpression): string | undefined {
	const callee = unwrapped(expression);
	if (isIdentifier(callee)) {
		return callee.text;
	}
	return isPropertyAccessExpression(callee) && isIdentifier(callee.expression) ? `${callee.expression.text}.${callee.name.text}` : undefined;
}
