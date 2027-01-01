import {
	isBindingElement,
	isCallExpression,
	isClassDeclaration,
	isIdentifier,
	isMethodDeclaration,
	isObjectLiteralExpression,
	isPropertyAccessExpression,
	isPropertyAssignment,
	isShorthandPropertyAssignment,
	isSpreadAssignment,
	isVariableDeclaration,
	type Node,
} from "typescript/ast";
import { calledName } from "#rules/stories/calledName.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

const SERVICE_CLASS = /^Context\.Service\b/u;
const DEFINES = /^define(?:Repository|Service)$/u;

export function definesService(node: Node): boolean {
	if (isClassDeclaration(node)) {
		return node.heritageClauses?.some(({ types }) => types.some(({ expression }) => SERVICE_CLASS.test(expression.getText()))) ?? false;
	}
	const made = isVariableDeclaration(node) ? node.initializer : undefined;
	return made !== undefined && isCallExpression(made) && DEFINES.test(calledName(made) ?? "");
}

// `store.open`, and `open` in `const { open } = yield* Store`
export function membersNamed(code: Node): ReadonlySet<string> {
	return new Set(
		nodesWhere(code, (node) => isPropertyAccessExpression(node) || isBindingElement(node)).map((node) => {
			const name = isBindingElement(node) ? (node.propertyName ?? node.name) : node.name;
			return name !== undefined && isIdentifier(name) ? name.text : "";
		}),
	);
}

function direct(code: Node): readonly Node[] {
	const found: Node[] = [];
	function visit(node: Node): void {
		found.push(node);
		if (!(isVariableDeclaration(node) && node.initializer !== undefined && !isObjectLiteralExpression(node.initializer))) {
			node.forEachChild(visit);
		}
	}
	code.forEachChild(visit);
	return found;
}

export function declaredIn(code: Node): ReadonlyMap<string, Node> {
	return new Map(
		direct(code)
			.filter(isVariableDeclaration)
			.flatMap((node) => nodesWhere(node.name, isIdentifier).map(({ text }) => [text, node] as const)),
	);
}

export function memberCode(code: Node, names: ReadonlySet<string>): readonly Node[] {
	return direct(code).flatMap((node): readonly Node[] => {
		const member = isPropertyAssignment(node) || isShorthandPropertyAssignment(node) || isMethodDeclaration(node);
		if (!(member && isIdentifier(node.name) && names.has(node.name.text))) {
			return [];
		}
		return [isPropertyAssignment(node) ? node.initializer : node];
	});
}

// `...(yield* rowOperations)` brings members from elsewhere.
export function spreadInto(code: Node): readonly Node[] {
	return direct(code).filter(isSpreadAssignment);
}
