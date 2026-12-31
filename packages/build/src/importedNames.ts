import { isImportDeclaration, isNamedImports, isNamespaceImport, isStringLiteral, type SourceFile } from "typescript/ast";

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

// What a file imports from its own project, whose imports start with "#" or ".".
export function importedFromProject(source: SourceFile): ReadonlySet<string> {
	return new Set(
		source.statements.flatMap((statement) => {
			const bindings = isImportDeclaration(statement) ? statement.importClause?.namedBindings : undefined;
			const isOwn = isImportDeclaration(statement) && isStringLiteral(statement.moduleSpecifier) && /^[#.]/u.test(statement.moduleSpecifier.text);
			return isOwn && bindings !== undefined && isNamedImports(bindings) ? bindings.elements.map((element) => element.name.text) : [];
		}),
	);
}
