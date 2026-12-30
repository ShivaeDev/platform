import {
	type Declaration,
	type ElementAccessExpression,
	findAncestor,
	type Identifier,
	isBindingElement,
	isElementAccessExpression,
	isIdentifier,
	isImportClause,
	isImportDeclaration,
	isImportSpecifier,
	isNamespaceImport,
	isObjectBindingPattern,
	isParenthesizedExpression,
	isPropertyAccessExpression,
	isStringLiteral,
	isStringLiteralLikeNode,
	isVariableDeclaration,
	type Node,
	type PropertyAccessExpression,
} from "typescript/ast";
import type { Checker, Symbol as TypeScriptSymbol } from "typescript/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { symbolAt } from "#compiler/symbols.ts";

export function importedModule(declaration: Declaration): string | undefined {
	if (!(isImportSpecifier(declaration) || isNamespaceImport(declaration) || isImportClause(declaration))) {
		return undefined;
	}
	const module = findAncestor(declaration, isImportDeclaration)?.moduleSpecifier;
	return module !== undefined && isStringLiteral(module) ? module.text : undefined;
}

function importedReference(declaration: Declaration): string | undefined {
	const module = importedModule(declaration);
	return module !== undefined && isImportSpecifier(declaration) ? `${module}.${(declaration.propertyName ?? declaration.name).text}` : module;
}

function memberName(node: PropertyAccessExpression | ElementAccessExpression): string | undefined {
	if (isPropertyAccessExpression(node)) {
		return node.name.text;
	}
	return isStringLiteralLikeNode(node.argumentExpression) ? node.argumentExpression.text : undefined;
}

function bindingReference(checker: Checker, declaration: Declaration, seen: Set<TypeScriptSymbol>): string | undefined {
	if (!(isBindingElement(declaration) && isObjectBindingPattern(declaration.parent))) {
		return undefined;
	}
	const variable = declaration.parent.parent;
	const name = declaration.propertyName ?? declaration.name;
	if (
		!isVariableDeclaration(variable)
		|| variable.initializer === undefined
		|| name === undefined
		|| !(isIdentifier(name) || isStringLiteral(name))
	) {
		return undefined;
	}
	const owner = boundaryReference(checker, variable.initializer, seen);
	return owner === undefined ? undefined : `${owner}.${name.text}`;
}

function symbolReference(checker: Checker, node: Identifier, seen: Set<TypeScriptSymbol>): string | undefined {
	const symbol = symbolAt(checker, node);
	if (symbol === undefined) {
		return node.text;
	}
	if (seen.has(symbol)) {
		return undefined;
	}
	seen.add(symbol);
	for (const declaration of declarationsOf(symbol)) {
		if (isVariableDeclaration(declaration) && declaration.initializer !== undefined) {
			return boundaryReference(checker, declaration.initializer, seen);
		}
		const imported = importedReference(declaration) ?? bindingReference(checker, declaration, seen);
		if (imported !== undefined) {
			return imported;
		}
	}
	return declarationsOf(symbol).some((declaration) => !declaration.getSourceFile().isDeclarationFile) ? undefined : node.text;
}

export function boundaryReference(checker: Checker, node: Node, seen = new Set<TypeScriptSymbol>()): string | undefined {
	if (isParenthesizedExpression(node)) {
		return boundaryReference(checker, node.expression, seen);
	}
	if (isPropertyAccessExpression(node) || isElementAccessExpression(node)) {
		const member = memberName(node);
		const owner = boundaryReference(checker, node.expression, seen);
		return owner === undefined || member === undefined ? undefined : `${owner}.${member}`;
	}
	return isIdentifier(node) ? symbolReference(checker, node, seen) : undefined;
}
