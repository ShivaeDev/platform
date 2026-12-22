import { type Expression, isCallExpression, isIdentifier, isPropertyAccessExpression } from "@typescript/native/ast";

// The name that a chain of calls and members ends with: `create` in `prisma.order.create(row)`.
export function lastName(node: Expression): string | undefined {
	if (isCallExpression(node)) {
		return lastName(node.expression);
	}
	if (isPropertyAccessExpression(node)) {
		return node.name.text;
	}
	return isIdentifier(node) ? node.text : undefined;
}
