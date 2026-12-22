import { findAncestor, isExternalModule, isModuleDeclaration, isParenthesizedExpression, isStringLiteral, type Node } from "@typescript/native/ast";
import type { Checker, NodeHandle, Program, Type } from "@typescript/native/sync";
import { typeOf } from "#compiler/symbols.ts";
import { nameAt } from "#imports/packageName.ts";

export const INSTALLED = "/node_modules/";

// A Promise subclass, an intersection with one or a thenable query builder awaits like a Promise, whatever its name.
export function thenable(checker: Checker, type: Type): boolean {
	if (type.isUnionType()) {
		return type.getTypes().some((member) => thenable(checker, member));
	}
	const then = checker.getPropertyOfType(type, "then");
	return then !== undefined && typeOf(checker, then).getCallSignatures().length > 0;
}

export function unwrapped(node: Node): Node {
	return isParenthesizedExpression(node.parent) ? unwrapped(node.parent) : node;
}

function hostGlobal(node: Node): boolean {
	const scope = findAncestor(node.parent, isModuleDeclaration);
	if (scope === undefined) {
		return !isExternalModule(node.getSourceFile());
	}
	return !isStringLiteral(scope.name) && (scope.name.text === "global" || hostGlobal(scope));
}

export function libraryDeclared(program: Program, workspace: ReadonlySet<string>) {
	const known = new Map<string, boolean>();
	function library(path: string): boolean {
		const at = path.lastIndexOf(INSTALLED);
		const name = at === -1 ? undefined : nameAt(path.slice(at + INSTALLED.length));
		return name !== undefined && !(name === "effect" || name.startsWith("@effect/") || name.startsWith("@shivaedev/") || workspace.has(name));
	}
	function declared(handle: NodeHandle): boolean {
		const declaration = handle.resolve();
		return declaration !== undefined && !program.isSourceFileDefaultLibrary(declaration.getSourceFile()) && !hostGlobal(declaration);
	}
	return (handle: NodeHandle): boolean => {
		if (!library(handle.path)) {
			return false;
		}
		const key = `${handle.path}\u0000${String(handle.index)}`;
		const found = known.get(key) ?? declared(handle);
		known.set(key, found);
		return found;
	};
}
