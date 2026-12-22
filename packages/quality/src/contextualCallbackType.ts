import {
	isArrowFunction,
	isFunctionExpression,
	isMethodDeclaration,
	isObjectLiteralExpression,
	type MethodDeclaration,
	type Node,
	SyntaxKind,
} from "@typescript/native/ast";
import type { Checker, Type } from "@typescript/native/sync";
import { isClassLike, isUnionOrIntersection } from "#compiler/nodes.ts";
import { propertyOf, typeOf } from "#compiler/symbols.ts";

function methodType(checker: Checker, type: Type | undefined, name: string): Type | undefined {
	const property = (type !== undefined && isUnionOrIntersection(type) ? type.getTypes() : [type]).flatMap((part) =>
		part === undefined ? [] : (propertyOf(part, name) ?? []),
	)[0];
	return property === undefined ? undefined : typeOf(checker, property);
}

function methodName(node: MethodDeclaration): string {
	return node.name.getText().replace(/^['"]|['"]$/gu, "");
}

function implementedMethodType(checker: Checker, node: MethodDeclaration): Type | undefined {
	if (!isClassLike(node.parent) || node.name === undefined) {
		return undefined;
	}
	for (const typeNode of (node.parent.heritageClauses ?? [])
		.filter((clause) => clause.token === SyntaxKind.ImplementsKeyword)
		.flatMap((clause) => clause.types)) {
		const type = methodType(checker, checker.getTypeAtLocation(typeNode), methodName(node));
		if (type !== undefined) {
			return type;
		}
	}
	return undefined;
}

export function contextualCallbackType(checker: Checker, node: Node): Type | undefined {
	if (isArrowFunction(node) || isFunctionExpression(node)) {
		return checker.getContextualType(node);
	}
	if (!isMethodDeclaration(node)) {
		return undefined;
	}
	if (isObjectLiteralExpression(node.parent)) {
		return methodType(checker, checker.getContextualType(node.parent), methodName(node));
	}
	return implementedMethodType(checker, node);
}
