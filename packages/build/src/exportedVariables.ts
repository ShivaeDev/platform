import {
	canHaveModifiers,
	isExportAssignment,
	isExportDeclaration,
	isIdentifier,
	isNamedExports,
	isVariableStatement,
	type SourceFile,
	type Statement,
	SyntaxKind,
	type VariableDeclaration,
} from "@typescript/native/ast";

export interface ExportedVariable {
	readonly name: string;
	readonly variable: VariableDeclaration;
}

function isExported(statement: Statement): boolean {
	return canHaveModifiers(statement) && statement.getModifiers()?.some((modifier) => modifier.kind === SyntaxKind.ExportKeyword) === true;
}

function declaredVariables(statement: Statement): readonly (readonly [string, VariableDeclaration])[] {
	return isVariableStatement(statement)
		? statement.declarationList.declarations.flatMap((variable) => (isIdentifier(variable.name) ? [[variable.name.text, variable] as const] : []))
		: [];
}

// Both `export const` and a separate `export { local as name }` export a variable; the list imports it by its exported name.
export function exportedVariables(source: SourceFile): readonly ExportedVariable[] {
	const declared = new Map(source.statements.flatMap(declaredVariables));
	const direct = source.statements
		.filter(isExported)
		.flatMap((statement) => declaredVariables(statement).map(([name, variable]) => ({ name, variable })));
	const listed = source.statements.flatMap((statement) =>
		isExportDeclaration(statement)
		&& statement.moduleSpecifier === undefined
		&& statement.exportClause !== undefined
		&& isNamedExports(statement.exportClause)
			? statement.exportClause.elements.flatMap((element) => {
					const variable = declared.get((element.propertyName ?? element.name).text);
					return variable === undefined ? [] : [{ name: element.name.text, variable }];
				})
			: [],
	);
	return [...direct, ...listed];
}

export function exportsAnything(source: SourceFile): boolean {
	return source.statements.some((statement) => isExported(statement) || isExportDeclaration(statement) || isExportAssignment(statement));
}
