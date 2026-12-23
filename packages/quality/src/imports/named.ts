import { isImportDeclaration, isNamedImports, isStringLiteral, type SourceFile, SyntaxKind } from "@typescript/native/ast";
import { lineOf } from "#imports/sites.ts";

export interface NamedImport {
	readonly line: number;
	readonly local: string;
	readonly module: string;
	readonly name: string;
}

// The values a file imports by name; `local` is what the file calls them.
export function namedImports(tree: SourceFile): readonly NamedImport[] {
	return tree.statements.filter(isImportDeclaration).flatMap((statement) => {
		const { importClause: clause, moduleSpecifier } = statement;
		const bindings = clause?.namedBindings;
		if (
			clause?.phaseModifier === SyntaxKind.TypeKeyword
			|| bindings === undefined
			|| !isNamedImports(bindings)
			|| !isStringLiteral(moduleSpecifier)
		) {
			return [];
		}
		return bindings.elements
			.filter((element) => !element.isTypeOnly)
			.map(({ name, propertyName }) => ({
				line: lineOf(tree, statement),
				local: name.text,
				module: moduleSpecifier.text,
				name: (propertyName ?? name).text,
			}));
	});
}
