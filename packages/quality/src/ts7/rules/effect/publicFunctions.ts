import {
	type CallExpression,
	type Declaration,
	isBindingElement,
	isCallExpression,
	isClassDeclaration,
	isExportAssignment,
	isFunctionDeclaration,
	isInterfaceDeclaration,
	isVariableDeclaration,
	type Node,
	type SourceFile,
	type VariableDeclaration,
} from "@typescript/native/ast";
import type { Checker, Type, Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { symbolAt, targetOf, typeOf } from "#compiler/symbols.ts";
import { ownsParameters } from "#ts7/rules/effect/ownsParameters.ts";

export function publicFunctions(sources: readonly SourceFile[], checker: Checker, surface: (type: Type) => void): void {
	const local = new Set(sources);
	const owned = ownsParameters(checker, local);
	const visited = new Set<TypeScriptSymbol>();
	function wrapped(value: CallExpression): void {
		if (checker.getTypeAtLocation(value).getCallSignatures().length === 0) {
			return;
		}
		for (const argument of value.arguments) {
			surface(checker.getTypeAtLocation(argument));
		}
	}

	function variable(declaration: VariableDeclaration, symbol: TypeScriptSymbol): void {
		surface(typeOf(checker, symbol));
		if (declaration.initializer !== undefined && isCallExpression(declaration.initializer)) {
			wrapped(declaration.initializer);
		}
	}

	function declarationSurface(declaration: Declaration, target: TypeScriptSymbol): void {
		if (!(local.has(declaration.getSourceFile()) && owned(declaration))) {
			return;
		}
		if (isBindingElement(declaration)) {
			surface(typeOf(checker, target));
		}
		if (isExportAssignment(declaration)) {
			surface(checker.getTypeAtLocation(declaration.expression));
		}
		if (isInterfaceDeclaration(declaration)) {
			surface(checker.getDeclaredTypeOfSymbol(target));
		}
		if (isFunctionDeclaration(declaration) || isClassDeclaration(declaration)) {
			surface(typeOf(checker, target));
		}
		if (isVariableDeclaration(declaration)) {
			variable(declaration, target);
		}
	}
	function exported(symbol: TypeScriptSymbol | undefined): void {
		if (symbol === undefined) {
			return;
		}
		const target = targetOf(checker, symbol);
		if (visited.has(target)) {
			return;
		}
		visited.add(target);
		for (const declaration of declarationsOf(target)) {
			declarationSurface(declaration, target);
		}
	}
	function publicClasses(node: Node): void {
		if (isClassDeclaration(node) && node.name !== undefined && owned(node)) {
			surface(checker.getTypeAtLocation(node.name));
		}
		node.forEachChild(publicClasses);
	}
	for (const source of sources) {
		publicClasses(source);
		const module = symbolAt(checker, source);
		for (const symbol of module === undefined ? [] : checker.getExportsOfModule(module)) {
			exported(symbol);
		}
	}
}
