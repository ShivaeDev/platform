import { isImportDeclaration, isNamedImports, isNamespaceImport, isStringLiteral, type SourceFile } from "@typescript/native/ast";

export interface ImportedNames {
	readonly named: ReadonlySet<string>;
	readonly namespaces: ReadonlySet<string>;
}

export function importedNames(source: SourceFile, module: string, name: string): ImportedNames {
	const bindings = source.statements.flatMap((statement) =>
		isImportDeclaration(statement) && isStringLiteral(statement.moduleSpecifier) && statement.moduleSpecifier.text === module
			? (statement.importClause?.namedBindings ?? [])
			: [],
	);
	return {
		named: new Set(
			bindings
				.flatMap((binding) => (isNamedImports(binding) ? binding.elements : []))
				.filter((element) => (element.propertyName ?? element.name).text === name)
				.map((element) => element.name.text),
		),
		namespaces: new Set(bindings.flatMap((binding) => (isNamespaceImport(binding) ? [binding.name.text] : []))),
	};
}
