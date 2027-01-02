import {
	type Expression,
	isIdentifier,
	isParenthesizedExpression,
	isQualifiedName,
	isSatisfiesExpression,
	isTypeReferenceNode,
} from "typescript/ast";
import { type ImportBindings, NAMESPACE } from "#rules/stories/importBindings.ts";

// Build's generator lists an app module in the server's module list, so the value is a registration that Platform consumes, not a second name.
const NAME = "AppModule";
const MODULE = "@shivaedev/server/AppModule.ts";

export function registersWithPlatform(node: Expression, bindings: ImportBindings): boolean {
	if (isParenthesizedExpression(node)) {
		return registersWithPlatform(node.expression, bindings);
	}
	if (!(isSatisfiesExpression(node) && isTypeReferenceNode(node.type))) {
		return false;
	}
	const { typeName } = node.type;
	if (isIdentifier(typeName)) {
		const named = bindings.get(typeName.text);
		return named?.imported === NAME && named.module === MODULE;
	}
	const namespace = isQualifiedName(typeName) && isIdentifier(typeName.left) ? bindings.get(typeName.left.text) : undefined;
	return namespace?.imported === NAMESPACE && typeName.right.text === NAME && namespace.module === MODULE;
}
