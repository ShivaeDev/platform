import {
	type ExportDeclaration,
	isClassDeclaration,
	isEnumDeclaration,
	isExportDeclaration,
	isFunctionDeclaration,
	isIdentifier,
	isInterfaceDeclaration,
	isModuleDeclaration,
	isNamedExports,
	isTypeAliasDeclaration,
	isVariableStatement,
	NodeFlags,
	type SourceFile,
	type Statement,
	type VariableStatement,
} from "typescript/ast";
import { isExported } from "#compiler/nodes.ts";
import { constantType, plainData } from "#naming/plainData.ts";

export interface OwnExport {
	readonly constant: boolean;
	readonly kind: "type" | "value";
	readonly name: string;
}

function variables(statement: VariableStatement): readonly OwnExport[] {
	const constant = (statement.declarationList.flags & NodeFlags.Const) !== 0;
	return statement.declarationList.declarations.flatMap((declaration) =>
		isIdentifier(declaration.name)
			? [
					{
						constant: constant && plainData(declaration.initializer),
						kind: "value" as const,
						name: declaration.name.text,
					},
				]
			: [],
	);
}

function declared(statement: Statement, constants: readonly string[] = []): readonly OwnExport[] {
	if (isVariableStatement(statement)) {
		return variables(statement);
	}
	if (isInterfaceDeclaration(statement) || isTypeAliasDeclaration(statement)) {
		return [{ constant: isTypeAliasDeclaration(statement) && constantType(statement.type, constants), kind: "type", name: statement.name.text }];
	}
	const named =
		isFunctionDeclaration(statement) || isClassDeclaration(statement) || isEnumDeclaration(statement) || isModuleDeclaration(statement)
			? statement.name
			: undefined;
	return named !== undefined && isIdentifier(named) ? [{ constant: false, kind: "value", name: named.text }] : [];
}

function ownDeclarations(source: SourceFile): readonly OwnExport[] {
	const values = source.statements.flatMap((statement) => (isVariableStatement(statement) ? variables(statement) : []));
	const constants = values.filter((entry) => entry.constant).map((entry) => entry.name);
	return source.statements.flatMap((statement) => declared(statement, constants));
}

function locals(source: SourceFile): ReadonlyMap<string, OwnExport> {
	const all = ownDeclarations(source);
	return new Map(all.map((local) => [local.name, local]));
}

function listed(statement: ExportDeclaration, known: ReadonlyMap<string, OwnExport>): readonly OwnExport[] {
	const clause = statement.exportClause;
	if (statement.moduleSpecifier !== undefined || clause === undefined || !isNamedExports(clause)) {
		return [];
	}
	return clause.elements.flatMap((element) => {
		const local = known.get((element.propertyName ?? element.name).text);
		if (local === undefined) {
			return [];
		}
		const typeOnly = statement.isTypeOnly || element.isTypeOnly;
		return [{ constant: local.constant, kind: typeOnly ? ("type" as const) : local.kind, name: element.name.text }];
	});
}

function exportsOf(statement: Statement, known: ReadonlyMap<string, OwnExport>): readonly OwnExport[] {
	if (isExportDeclaration(statement)) {
		return listed(statement, known);
	}
	return isExported(statement) ? declared(statement).map((entry) => known.get(entry.name) ?? entry) : [];
}

export function ownExports(source: SourceFile): readonly OwnExport[] {
	const known = locals(source);
	const all = source.statements.flatMap((statement) => exportsOf(statement, known));
	return [...new Map(all.map((entry) => [`${entry.kind} ${entry.name}`, entry])).values()];
}
