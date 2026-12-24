import {
	type Expression,
	isIdentifier,
	isParenthesizedExpression,
	isQualifiedName,
	isSatisfiesExpression,
	isTypeReferenceNode,
} from "typescript/ast";
import { type ImportBindings, NAMESPACE } from "#rules/stories/importBindings.ts";

// Build's generator lists an app module in the server's module list, and react's session router mounts an app's routing, so the value is a registration that Platform consumes, not a second name.
const REGISTRATIONS = new Map([
	["AppModule", "@shivaedev/server/AppModule.ts"],
	["SessionRouting", "@shivaedev/react/client/sessionRouter.ts"],
]);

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
		return named !== undefined && REGISTRATIONS.get(named.imported) === named.module;
	}
	const namespace = isQualifiedName(typeName) && isIdentifier(typeName.left) ? bindings.get(typeName.left.text) : undefined;
	return namespace?.imported === NAMESPACE && REGISTRATIONS.get(typeName.right.text) === namespace.module;
}
