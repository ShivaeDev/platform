import {
	type Expression,
	type ImportDeclaration,
	isIdentifier,
	isImportDeclaration,
	isNamespaceImport,
	isPropertyAccessExpression,
	isStringLiteral,
	type SourceFile,
} from "typescript/ast";
import { unwrapped } from "#rules/stories/syntax.ts";

export interface ImportBinding {
	readonly imported: string;
	readonly module: string;
}

export type ImportBindings = ReadonlyMap<string, ImportBinding>;

export const NAMESPACE = "*";

function bindingsOf({ importClause, moduleSpecifier }: ImportDeclaration): ReadonlyArray<readonly [string, ImportBinding]> {
	if (importClause === undefined || !isStringLiteral(moduleSpecifier)) {
		return [];
	}
	const module = moduleSpecifier.text;
	const { name, namedBindings } = importClause;
	const named: ReadonlyArray<readonly [string, ImportBinding]> =
		namedBindings === undefined || isNamespaceImport(namedBindings)
			? []
			: namedBindings.elements.map((element) => [element.name.text, { imported: (element.propertyName ?? element.name).text, module }]);
	return [
		...(name === undefined ? [] : [[name.text, { imported: "default", module }] as const]),
		...(namedBindings !== undefined && isNamespaceImport(namedBindings)
			? [[namedBindings.name.text, { imported: NAMESPACE, module }] as const]
			: named),
	];
}

const known = new WeakMap<SourceFile, ImportBindings>();

export function importBindings(source: SourceFile): ImportBindings {
	const bindings = known.get(source) ?? new Map(source.statements.filter(isImportDeclaration).flatMap(bindingsOf));
	known.set(source, bindings);
	return bindings;
}

// What a name, or a member of a namespace, was imported as.
export function importedValue(node: Expression, bindings: ImportBindings): ImportBinding | undefined {
	const value = unwrapped(node);
	if (isIdentifier(value)) {
		return bindings.get(value.text);
	}
	const namespace = isPropertyAccessExpression(value) && isIdentifier(value.expression) ? bindings.get(value.expression.text) : undefined;
	return isPropertyAccessExpression(value) && namespace?.imported === NAMESPACE ? { imported: value.name.text, module: namespace.module } : undefined;
}
