import { posix } from "node:path";
import {
	type CallExpression,
	type Expression,
	isArrayLiteralExpression,
	isCallExpression,
	isIdentifier,
	isMetaProperty,
	isObjectLiteralExpression,
	isPropertyAccessExpression,
	isPropertyAssignment,
	isSpreadElement,
	isStringLiteralLikeNode,
	type Node,
} from "@typescript/native/ast";
import { type BuildBindings, buildEntryValue, buildOption } from "#buildEntryValue.ts";
import { importedName } from "#importedName.ts";

function ofThisModule(node: Expression, name: "dirname" | "url"): boolean {
	return isPropertyAccessExpression(node) && isMetaProperty(node.expression) && node.name.text === name;
}

function pathFromCall(node: CallExpression, cwd: string, paths: (expression: Expression) => readonly string[]): readonly string[] {
	if (node.expression.getText() === "process.cwd" && node.arguments.length === 0) {
		return [cwd];
	}
	const called = importedName(node.expression);
	const [argument] = node.arguments;
	if (called?.module === "node:url" && called.imported === "fileURLToPath" && argument !== undefined) {
		return ofThisModule(argument, "url") ? [node.getSourceFile().fileName] : [];
	}
	if (called === undefined || !/^(?:node:)?path$/u.test(called.module) || !["join", "resolve", "dirname"].includes(called.imported)) {
		return [];
	}
	const parts = node.arguments.map(paths);
	if (parts.some((part) => part.length !== 1)) {
		return [];
	}
	const values = parts.flat();
	if (called.imported === "resolve") {
		return [posix.resolve(cwd, ...values)];
	}
	return [called.imported === "dirname" ? posix.dirname(values[0] ?? "") : posix.join(...values)];
}

function valuesOf(node: Expression): readonly Expression[] {
	if (isArrayLiteralExpression(node)) {
		return node.elements;
	}
	if (!isObjectLiteralExpression(node)) {
		return [];
	}
	const input = buildOption(node, "in");
	return input === undefined ? node.properties.flatMap((property) => (isPropertyAssignment(property) ? [property.initializer] : [])) : [input];
}

export function buildEntryPaths(
	expression: Expression,
	cwd: string,
	bindings: BuildBindings = new Map(),
	active: ReadonlySet<Node> = new Set(),
): readonly string[] {
	const node = buildEntryValue(expression, bindings);
	if (active.has(node)) {
		return [];
	}
	const visited = new Set([...active, node]);
	function paths(value: Expression) {
		return buildEntryPaths(value, cwd, bindings, visited);
	}
	if (isStringLiteralLikeNode(node)) {
		return [node.text];
	}
	if (isSpreadElement(node)) {
		return paths(node.expression);
	}
	if ((isIdentifier(node) && node.text === "__dirname") || ofThisModule(node, "dirname")) {
		return [posix.dirname(node.getSourceFile().fileName)];
	}
	return isCallExpression(node) ? pathFromCall(node, cwd, paths) : valuesOf(node).flatMap(paths);
}
