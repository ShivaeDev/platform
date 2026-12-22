import {
	type Declaration,
	isArrowFunction,
	isCallExpression,
	isFunctionExpression,
	isMethodDeclaration,
	isObjectLiteralExpression,
	type MethodDeclaration,
	type Node,
	type ParameterDeclaration,
	SyntaxKind,
} from "@typescript/native/ast";
import type { Checker, Signature, Type } from "@typescript/native/sync";
import { isClassLike, isUnionOrIntersection, signatureDeclaration } from "#compiler/nodes.ts";
import { propertyOf, signatureAt, typeOf } from "#compiler/symbols.ts";

export function foreignDeclaration(node: Declaration): boolean {
	const file = node.getSourceFile().fileName.replaceAll("\\", "/");
	return file.includes("/node_modules/") && !/\/(?:effect|@effect|@shivaedev)\//u.test(file);
}

export function suppliedSignature(signature: Signature | undefined): boolean {
	const declaration = signatureDeclaration(signature);
	return declaration !== undefined && foreignDeclaration(declaration);
}

function methodTypes(checker: Checker, type: Type | undefined, name: string): readonly Type[] {
	if (type === undefined) {
		return [];
	}
	return (isUnionOrIntersection(type) ? type.getTypes() : [type]).flatMap((part) => {
		const property = propertyOf(part, name);
		return property === undefined ? [] : [typeOf(checker, property)];
	});
}

function methodType(checker: Checker, type: Type | undefined, name: string): Type | undefined {
	return methodTypes(checker, type, name)[0];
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

function callbackSignatures(checker: Checker, type: Type): readonly Signature[] {
	const members = isUnionOrIntersection(type) ? type.getTypes() : [type];
	return members.flatMap((member) => {
		const callable = checker.getNonNullableType(member).getCallSignatures();
		if (callable.length > 0) {
			return callable;
		}
		const handler = propertyOf(member, "handler");
		return handler === undefined ? [] : callbackSignatures(checker, typeOf(checker, handler));
	});
}

function contextualCallbackTypes(checker: Checker, node: Node): readonly Type[] {
	if (isArrowFunction(node) || isFunctionExpression(node)) {
		const contextual = checker.getContextualType(node);
		return contextual === undefined ? [] : [contextual];
	}
	if (!isMethodDeclaration(node)) {
		return [];
	}
	if (isObjectLiteralExpression(node.parent)) {
		return methodTypes(checker, checker.getContextualType(node.parent), methodName(node));
	}
	if (!isClassLike(node.parent) || node.name === undefined) {
		return [];
	}
	return (node.parent.heritageClauses ?? [])
		.filter((clause) => clause.token === SyntaxKind.ImplementsKeyword)
		.flatMap((clause) => clause.types)
		.flatMap((typeNode) => methodTypes(checker, checker.getTypeAtLocation(typeNode), methodName(node)));
}

export function foreignCallbackParameter(checker: Checker, parameter: ParameterDeclaration): boolean {
	const fn = parameter.parent;
	if (contextualCallbackTypes(checker, fn).some((type) => callbackSignatures(checker, type).some((signature) => suppliedSignature(signature)))) {
		return true;
	}
	if (!((isArrowFunction(fn) || isFunctionExpression(fn)) && isCallExpression(fn.parent) && fn.parent.arguments.includes(fn))) {
		return false;
	}
	const owner = signatureAt(checker, fn.parent);
	return suppliedSignature(owner);
}
