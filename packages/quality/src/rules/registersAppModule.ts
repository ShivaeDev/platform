import {
	type Expression,
	isIdentifier,
	isParenthesizedExpression,
	isQualifiedName,
	isSatisfiesExpression,
	isTypeReferenceNode,
} from "@typescript/native/ast";
import { type ImportBindings, NAMESPACE } from "#ts7/rules/stories/importBindings.ts";

const APP_MODULE = "@shivaedev/server/AppModule.ts";

// Build's generator lists this syntax in the server's module list, so the value is a registration it consumes, not a second name.
export function registersAppModule(node: Expression, bindings: ImportBindings): boolean {
	if (isParenthesizedExpression(node)) {
		return registersAppModule(node.expression, bindings);
	}
	if (!(isSatisfiesExpression(node) && isTypeReferenceNode(node.type))) {
		return false;
	}
	const { typeName } = node.type;
	const named = isIdentifier(typeName) ? bindings.get(typeName.text) : undefined;
	const namespace =
		isQualifiedName(typeName) && isIdentifier(typeName.left) && typeName.right.text === "AppModule" ? bindings.get(typeName.left.text) : undefined;
	return (named?.imported === "AppModule" && named.module === APP_MODULE) || (namespace?.imported === NAMESPACE && namespace.module === APP_MODULE);
}
