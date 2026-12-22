import {
	type Expression,
	type Identifier,
	isCallExpression,
	isElementAccessExpression,
	isIdentifier,
	isImportClause,
	isImportSpecifier,
	isNamespaceImport,
	isPropertyAccessExpression,
	isVariableDeclaration,
	type Node,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { symbolAt, targetAt } from "#compiler/symbols.ts";
import { isTestCode } from "#naming/testName.ts";
import { importFrom } from "#rules/stories/importOrigin.ts";
import { memberName, unwrapped } from "#ts7/rules/stories/syntax.ts";

export interface FakeReference {
	readonly module: string;
	readonly names: readonly string[];
}

function imported(node: Node): FakeReference | undefined {
	if (!(isImportSpecifier(node) || isNamespaceImport(node) || isImportClause(node))) {
		return undefined;
	}
	const module = importFrom(node);
	const name = isImportSpecifier(node) ? (node.propertyName ?? node.name).text : "default";
	return module === undefined ? undefined : { module, names: isNamespaceImport(node) ? [] : [name] };
}

export function fakeReferences(checker: Checker, owned: ReadonlySet<string>) {
	function initializer(node: Node): Expression | undefined {
		const [declared] = declarationsOf(targetAt(checker, node));
		return declared !== undefined && isVariableDeclaration(declared) ? declared.initializer : undefined;
	}
	function concreteService(node: Expression): boolean {
		const value = initializer(node);
		return (
			value !== undefined
			&& isCallExpression(value)
			&& memberName(value.expression) === undefined
			&& reference(value.expression)?.names.includes("defineService") === true
		);
	}
	function reference(expression: Expression, seen = new Set<Node>()): FakeReference | undefined {
		const node = unwrapped(expression);
		if (seen.has(node)) {
			return undefined;
		}
		seen.add(node);
		if (isPropertyAccessExpression(node) || isElementAccessExpression(node)) {
			const base = reference(node.expression, seen);
			const name = memberName(node);
			return base === undefined || name === undefined ? undefined : { ...base, names: [...base.names, name] };
		}
		return isIdentifier(node) ? binding(node, seen) : undefined;
	}

	function binding(node: Identifier, seen: Set<Node>): FakeReference | undefined {
		const symbol = symbolAt(checker, node);
		for (const declared of declarationsOf(symbol)) {
			const importedName = imported(declared);
			if (importedName !== undefined) {
				return importedName;
			}
			if (isVariableDeclaration(declared) && declared.initializer !== undefined) {
				return reference(declared.initializer, seen);
			}
		}
		return symbol === undefined && node.text === "vi" ? { module: "vitest", names: ["vi"] } : undefined;
	}

	function ownedPath(file: string | undefined, includeTests: boolean): string | undefined {
		const local = file?.slice(1);
		return local !== undefined && owned.has(local) && (!isTestCode(local) || includeTests) ? local : undefined;
	}

	function owner(expression: Expression, importedTests = false): string | undefined {
		const node = unwrapped(expression);
		const symbol = targetAt(checker, node);
		const aliased = symbol !== symbolAt(checker, node);
		const path = declarationsOf(symbol)[0]?.getSourceFile().fileName;
		const local = ownedPath(path, importedTests && aliased);
		if (local !== undefined) {
			return local;
		}
		if (isPropertyAccessExpression(node) || isElementAccessExpression(node)) {
			return owner(node.expression, importedTests);
		}
		const declaration = symbol?.valueDeclaration?.resolve();
		return declaration !== undefined && isVariableDeclaration(declaration) && declaration.initializer !== undefined
			? owner(declaration.initializer, importedTests)
			: undefined;
	}
	return { concreteService, initializer, owner, reference };
}

export function fakeApi(reference: FakeReference | undefined): string | undefined {
	if (reference === undefined) {
		return undefined;
	}
	const { module, names } = reference;
	if ((module === "vitest" || module === "@effect/vitest") && names[0] === "vi" && names.length === 2) {
		return `vi.${names[1]}`;
	}
	const path = module.startsWith("effect/") ? [module.slice("effect/".length), ...names] : names;
	return (module === "effect" || module.startsWith("effect/")) && path.length === 2 ? path.join(".") : undefined;
}
