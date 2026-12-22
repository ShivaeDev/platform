import ts from "typescript";
import { nameAt } from "#imports/packageName.ts";

export const INSTALLED = "/node_modules/";

// A Promise subclass, an intersection with one or a thenable query builder awaits like a Promise, whatever its name.
export function thenable(checker: ts.TypeChecker, type: ts.Type): boolean {
	if (type.isUnion()) {
		return type.types.some((member) => thenable(checker, member));
	}
	const then = checker.getPropertyOfType(type, "then");
	return then !== undefined && checker.getTypeOfSymbol(then).getCallSignatures().length > 0;
}

export function unwrapped(node: ts.Node): ts.Node {
	return ts.isParenthesizedExpression(node.parent) ? unwrapped(node.parent) : node;
}

function hostGlobal(node: ts.Node): boolean {
	const scope = ts.findAncestor(node.parent, ts.isModuleDeclaration);
	if (scope === undefined) {
		return !ts.isExternalModule(node.getSourceFile());
	}
	return (scope.flags & ts.NodeFlags.GlobalAugmentation) !== 0 || (!ts.isStringLiteral(scope.name) && hostGlobal(scope));
}

export function libraryDeclared(program: ts.Program, workspace: ReadonlySet<string>, declaration: ts.Node): boolean {
	const file = declaration.getSourceFile();
	const at = file.fileName.lastIndexOf(INSTALLED);
	const name = at === -1 ? undefined : nameAt(file.fileName.slice(at + INSTALLED.length));
	return (
		name !== undefined
		&& !(name === "effect" || name.startsWith("@effect/") || name.startsWith("@shivaedev/") || workspace.has(name))
		&& !program.isSourceFileDefaultLibrary(file)
		&& !hostGlobal(declaration)
	);
}
