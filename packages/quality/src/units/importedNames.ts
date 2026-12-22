import {
	type Expression,
	isElementAccessExpression,
	isExportDeclaration,
	isIdentifier,
	isImportDeclaration,
	isNamespaceExport,
	isNamespaceImport,
	isPropertyAccessExpression,
	isStringLiteral,
	type Node,
	type Statement,
	SyntaxKind,
} from "@typescript/native/ast";
import { type ImportBindings, NAMESPACE } from "#ts7/rules/stories/importBindings.ts";
import { memberName, unwrapped } from "#ts7/rules/stories/syntax.ts";

export interface ImportedName {
	readonly module: string;
	readonly path: readonly string[];
}

const EFFECT = /^effect(?:\/testing)?(?:\/(?<name>[A-Z]\w*))?$/u;

function importedName(module: string, path: readonly string[]): ImportedName {
	const effect = EFFECT.exec(module);
	const own = effect?.groups?.name;
	return effect === null ? { module, path } : { module: "effect", path: own === undefined ? path : [own, ...path] };
}

// What a chain such as Effect.runSync names, through the imports of its module.
export function nameOf(node: Expression, bindings: ImportBindings): ImportedName | undefined {
	const value = unwrapped(node);
	if (isIdentifier(value)) {
		const binding = bindings.get(value.text) ?? (value.text === "vi" ? { imported: "vi", module: "vitest" } : undefined);
		return binding === undefined ? undefined : importedName(binding.module, binding.imported === NAMESPACE ? [] : [binding.imported]);
	}
	const receiver = isPropertyAccessExpression(value) || isElementAccessExpression(value) ? nameOf(value.expression, bindings) : undefined;
	const member = memberName(value);
	return receiver === undefined || member === undefined ? undefined : { ...receiver, path: [...receiver.path, member] };
}

interface TakenName {
	readonly name: ImportedName;
	readonly node: Node;
}

function takenFrom(statement: Statement) {
	if (isImportDeclaration(statement) && statement.importClause?.phaseModifier !== SyntaxKind.TypeKeyword) {
		return { from: statement.moduleSpecifier, names: statement.importClause?.namedBindings };
	}
	return isExportDeclaration(statement) && !statement.isTypeOnly ? { from: statement.moduleSpecifier, names: statement.exportClause } : undefined;
}

// The values a statement imports or passes on by name, or the whole module.
export function takenNames(statement: Statement): readonly TakenName[] {
	const { from, names } = takenFrom(statement) ?? {};
	if (from === undefined || !isStringLiteral(from)) {
		return [];
	}
	return names === undefined || isNamespaceImport(names) || isNamespaceExport(names)
		? [{ name: importedName(from.text, []), node: names ?? statement }]
		: [...names.elements]
				.filter((element) => !element.isTypeOnly)
				.map((element) => ({ name: importedName(from.text, [(element.propertyName ?? element.name).text]), node: element }));
}
