import {
	type CallExpression,
	isBinaryExpression,
	isCallExpression,
	isIdentifier,
	isNewExpression,
	isPropertyAccessExpression,
	type Node,
	SyntaxKind,
} from "typescript/ast";

// The methods that only read the value they are called on, and the matchers of Vitest.
const READS =
	/\.(?:at|every|filter|find|findLast|flatMap|get|has|includes|join|map|objectContaining|replace|slice|some|split|startsWith|stringContaining|toLowerCase|toUpperCase)$/u;
// `store.getState()`: a getter that takes nothing hands out what is there.
const GETTER = /\.get[A-Z]\w*$/u;
const DELAYED = /^(?:async|function\*)/u;

function reads({ arguments: given, expression }: CallExpression, readers: ReadonlySet<string>): boolean {
	const called = expression.getText();
	return READS.test(called) || (given.length === 0 && GETTER.test(called)) || (isIdentifier(expression) && readers.has(called));
}

function acts(node: Node, readers: ReadonlySet<string>): boolean {
	const own =
		isNewExpression(node)
		|| (isCallExpression(node) && !reads(node, readers))
		|| (isBinaryExpression(node) && node.operatorToken.kind === SyntaxKind.EqualsToken);
	return own || node.forEachChild((child) => acts(child, readers)) === true;
}

function looks(node: Node): boolean {
	return isPropertyAccessExpression(node) || isBinaryExpression(node) || node.forEachChild(looks) === true;
}

export function pureReader(helper: Node, readers: ReadonlySet<string>): boolean {
	return !DELAYED.test(helper.getText()) && looks(helper) && !acts(helper, readers);
}
