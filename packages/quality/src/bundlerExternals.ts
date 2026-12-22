import {
	type Expression,
	type Identifier,
	isArrayLiteralExpression,
	isCallExpression,
	isIdentifier,
	isPropertyAccessExpression,
	isSpreadElement,
	isStringLiteralLikeNode,
	type Node,
	type ObjectLiteralExpression,
} from "@typescript/native/ast";
import { type BuildBindings, buildEntryValue, buildOption, declaredValue } from "#buildEntryValue.ts";
import type { BuildModules } from "#buildModules.ts";
import { importedName } from "#importedName.ts";
import { packageNameOf } from "#imports/packageName.ts";

function importedConstant(node: Identifier, modules: BuildModules): Expression | undefined {
	const imported = importedName(node);
	const path = imported === undefined ? undefined : modules.imported(node, imported.module);
	const tree = path === undefined ? undefined : modules.trees.get(path);
	return tree === undefined || imported === undefined ? undefined : declaredValue(tree.statements, imported.imported);
}

function externalNames(
	expression: Expression,
	bindings: BuildBindings,
	modules: BuildModules,
	active: ReadonlySet<Node> = new Set(),
): readonly string[] {
	const node = buildEntryValue(expression, bindings);
	if (active.has(node)) {
		return [];
	}
	const visited = new Set([...active, node]);
	function names(value: Expression) {
		return externalNames(value, bindings, modules, visited);
	}
	if (isStringLiteralLikeNode(node)) {
		return [node.text];
	}
	if (isSpreadElement(node)) {
		return names(node.expression);
	}
	if (isArrayLiteralExpression(node)) {
		return node.elements.flatMap(names);
	}
	if (isIdentifier(node)) {
		const value = importedConstant(node, modules);
		return value === undefined ? [] : names(value);
	}
	// A filter keeps only names the list already declares external, so the whole list stands in for its predicate.
	return isCallExpression(node) && isPropertyAccessExpression(node.expression) && node.expression.name.text === "filter"
		? names(node.expression.expression)
		: [];
}

export function bundlerExternals(options: ObjectLiteralExpression, bindings: BuildBindings, modules: BuildModules): readonly string[] {
	const external = buildOption(options, "external");
	return external === undefined
		? []
		: externalNames(external, bindings, modules)
				.filter((name) => !(name.startsWith(".") || name.startsWith("/")))
				.map(packageNameOf);
}
