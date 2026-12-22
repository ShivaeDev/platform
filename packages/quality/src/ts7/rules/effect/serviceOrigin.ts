import {
	type Declaration,
	isArrowFunction,
	isCallExpression,
	isClassDeclaration,
	isFunctionDeclaration,
	isFunctionExpression,
	isIdentifier,
	isInterfaceDeclaration,
	isIntersectionTypeNode,
	isParameterDeclaration,
	isParenthesizedTypeNode,
	isPropertyAccessExpression,
	isQualifiedName,
	isTypeAliasDeclaration,
	isTypeParameterDeclaration,
	isTypeQueryNode,
	isTypeReferenceNode,
	isUnionTypeNode,
	isVariableDeclaration,
	type Node,
	type TypeNode,
} from "@typescript/native/ast";
import type { Checker, Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import { declarationsOf, isFunctionLike } from "#compiler/nodes.ts";
import { symbolAt, targetOf } from "#compiler/symbols.ts";
import { returnValues } from "#ts7/rules/stories/returnValues.ts";

const origins = new WeakMap<Checker, Map<TypeScriptSymbol, boolean>>();

export const SERVICE_NAMES = new Set(["Service", "ServiceClass", "Key", "Reference", "Tag", "TagClass", "GenericTag"]);

function annotation(declaration: Declaration): TypeNode | undefined {
	if (
		isVariableDeclaration(declaration)
		|| isParameterDeclaration(declaration)
		|| isTypeAliasDeclaration(declaration)
		|| isFunctionLike(declaration)
	) {
		return declaration.type;
	}
	return isTypeParameterDeclaration(declaration) ? declaration.constraint : undefined;
}

function declarationOrigin(checker: Checker, declaration: Declaration, seen: Set<TypeScriptSymbol>): boolean {
	const type = annotation(declaration);
	if (type !== undefined && serviceOrigin(checker, type, seen)) {
		return true;
	}
	if (isVariableDeclaration(declaration) && declaration.initializer !== undefined) {
		return serviceOrigin(checker, declaration.initializer, seen);
	}
	if (isClassDeclaration(declaration) || isInterfaceDeclaration(declaration)) {
		return (
			declaration.heritageClauses?.some((clause) =>
				clause.types.some((base) => serviceOrigin(checker, isTypeReferenceNode(base) ? base : base.expression, seen)),
			) ?? false
		);
	}
	return isFunctionLike(declaration) && returnValues(declaration).some((value) => value !== undefined && serviceOrigin(checker, value, seen));
}

function symbolOrigin(checker: Checker, symbol: TypeScriptSymbol, seen: Set<TypeScriptSymbol>): boolean {
	const target = targetOf(checker, symbol);
	const known = origins.get(checker) ?? new Map<TypeScriptSymbol, boolean>();
	origins.set(checker, known);
	const previous = known.get(target);
	if (previous !== undefined) {
		return previous;
	}
	const root = seen.size === 0;
	if (seen.has(target)) {
		return false;
	}
	seen.add(target);
	const result = declarationsOf(target).some((declaration) => {
		const file = declaration.getSourceFile().fileName.replaceAll("\\", "/");
		if (
			/\/effect\/(?:src|dist)\/(?:Context|Effect)(?:\.d)?\.ts$/u.test(file)
			&& SERVICE_NAMES.has(target.name)
			&& (isVariableDeclaration(declaration)
				|| isFunctionDeclaration(declaration)
				|| isClassDeclaration(declaration)
				|| isInterfaceDeclaration(declaration)
				|| isTypeAliasDeclaration(declaration))
		) {
			return true;
		}
		if (file.endsWith("/service/src/defineService.ts") && target.name === "defineService") {
			return true;
		}
		return declarationOrigin(checker, declaration, seen);
	});
	if (root) {
		known.set(target, result);
	}
	return result;
}

function reference(node: Node): Node | undefined {
	if (isCallExpression(node)) {
		return node.expression;
	}
	if (isTypeReferenceNode(node)) {
		return node.typeName;
	}
	if (isTypeQueryNode(node)) {
		return node.exprName;
	}
	return isParenthesizedTypeNode(node) ? node.type : undefined;
}

export function serviceOrigin(checker: Checker, node: Node | TypeScriptSymbol, seen = new Set<TypeScriptSymbol>()): boolean {
	if (!("kind" in node)) {
		return symbolOrigin(checker, node, seen);
	}
	const referred = reference(node);
	if (referred !== undefined) {
		return serviceOrigin(checker, referred, seen);
	}
	if (isUnionTypeNode(node) || isIntersectionTypeNode(node)) {
		return node.types.some((part) => serviceOrigin(checker, part, seen));
	}
	if (isFunctionExpression(node) || isArrowFunction(node)) {
		return returnValues(node).some((value) => value !== undefined && serviceOrigin(checker, value, seen));
	}
	if (isPropertyAccessExpression(node) && !SERVICE_NAMES.has(node.name.text)) {
		return false;
	}
	const location = isQualifiedName(node) ? node.right : node;
	if (!(isIdentifier(location) || isPropertyAccessExpression(location))) {
		return false;
	}
	const symbol = symbolAt(checker, isPropertyAccessExpression(location) ? location.name : location);
	return symbol !== undefined && symbolOrigin(checker, symbol, seen);
}
