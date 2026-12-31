import {
	type Expression,
	type Identifier,
	isClassDeclaration,
	isEnumDeclaration,
	isFunctionDeclaration,
	isIdentifier,
	isImportDeclaration,
	isNamedImports,
	isNamespaceImport,
	isPropertyAccessExpression,
	isPropertyAssignment,
	isShorthandPropertyAssignment,
	isStringLiteral,
	isVariableStatement,
	type Node,
	type SourceFile,
	type Statement,
	SyntaxKind,
} from "typescript/ast";
import type { Copied } from "#emit.ts";
import { importOf } from "#importOf.ts";

interface Binding {
	readonly name: string;
	readonly specifier: string;
	readonly typeOnly: boolean;
}

function bindingsIn(statement: Statement): readonly (readonly [string, Binding])[] {
	if (!(isImportDeclaration(statement) && isStringLiteral(statement.moduleSpecifier))) {
		return [];
	}
	const specifier = statement.moduleSpecifier.text;
	const { name: whole, namedBindings, phaseModifier } = statement.importClause ?? {};
	const typeOnly = phaseModifier === SyntaxKind.TypeKeyword;
	const own = whole === undefined ? [] : [[whole.text, { name: "default", specifier, typeOnly }] as const];
	if (namedBindings === undefined) {
		return own;
	}
	if (isNamespaceImport(namedBindings)) {
		return [...own, [namedBindings.name.text, { name: "*", specifier, typeOnly }]];
	}
	const named = isNamedImports(namedBindings) ? namedBindings.elements : [];
	return [
		...own,
		...named.map(
			({ isTypeOnly, name, propertyName = name }) => [name.text, { name: propertyName.text, specifier, typeOnly: typeOnly || isTypeOnly }] as const,
		),
	];
}

function declaredIn(statement: Statement): readonly string[] {
	if (isVariableStatement(statement)) {
		return statement.declarationList.declarations.flatMap(({ name }) => (isIdentifier(name) ? [name.text] : []));
	}
	const declares = isClassDeclaration(statement) || isEnumDeclaration(statement) || isFunctionDeclaration(statement);
	return declares && statement.name !== undefined ? [statement.name.text] : [];
}

function isKey(node: Node): boolean {
	const { parent } = node;
	return (isPropertyAccessExpression(parent) || isPropertyAssignment(parent)) && parent.name === node;
}

// Copies what a page says about itself into a file that has only the imports it names.
export function fieldCopier(source: SourceFile) {
	const bindings = new Map(source.statements.flatMap(bindingsIn));
	const locals = new Set(source.statements.flatMap(declaredIn));
	const refusals: string[] = [];
	function taken(label: string, { parent, text: name }: Identifier): Copied {
		const binding = bindings.get(name);
		if (binding?.specifier.startsWith(".")) {
			refusals.push(`${label} imports ${name} from "${binding.specifier}"; import it by a # path, so that src/generated/client/routes.ts can too`);
		} else if (binding !== undefined) {
			const shorthand = isShorthandPropertyAssignment(parent) ? [`${name}: `] : [];
			return [...shorthand, importOf(binding.specifier, binding.name, { local: name, typeOnly: binding.typeOnly })];
		} else if (locals.has(name)) {
			refusals.push(`${label} uses ${name} of the same file; move ${name} to a file of its own, such as the module's model.ts, and import it`);
		}
		return [name];
	}
	function copy(label: string, node: Expression): Copied {
		const parts: Copied[number][] = [];
		let position = node.getStart(source);
		function visit(child: Node) {
			if (isIdentifier(child) && !isKey(child)) {
				parts.push(source.text.slice(position, child.getStart(source)), ...taken(label, child));
				position = child.end;
			}
			child.forEachChild(visit);
		}
		visit(node);
		return [...parts, source.text.slice(position, node.end)];
	}
	return { copy, refusals };
}
