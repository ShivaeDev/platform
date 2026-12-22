import { isExportAssignment, isExportDeclaration, type SourceFile, type Statement, SyntaxKind } from "@typescript/native/ast";
import { ownExports } from "#naming/ownExports.ts";

function isDefault(statement: Statement): boolean {
	return isExportAssignment(statement)
		? !statement.isExportEquals
		: (statement.getModifiers()?.some(({ kind }) => kind === SyntaxKind.DefaultKeyword) ?? false);
}

// A module that re-exports another may export any name that module does, so only a module without re-exports gets a definite answer.
export function exportsName(tree: SourceFile, name: string): boolean | undefined {
	if (tree.statements.some((statement) => isExportDeclaration(statement) && statement.moduleSpecifier !== undefined)) {
		return undefined;
	}
	return name === "default" ? tree.statements.some(isDefault) : ownExports(tree).some((entry) => entry.name === name);
}
