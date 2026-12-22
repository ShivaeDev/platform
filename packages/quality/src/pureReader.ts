import { isBinaryExpression, isCallExpression, isNewExpression, isPropertyAccessExpression, type Node, SyntaxKind } from "@typescript/native/ast";

// The methods that only read the value they are called on, and the matchers of Vitest.
const READS =
	/\.(?:at|every|filter|find|flatMap|get|has|includes|join|map|objectContaining|replace|slice|some|split|startsWith|stringContaining|toLowerCase|toUpperCase)$/u;
const DELAYED = /^(?:async|function\*)/u;

function acts(node: Node): boolean {
	const own =
		isNewExpression(node)
		|| (isCallExpression(node) && !READS.test(node.expression.getText()))
		|| (isBinaryExpression(node) && node.operatorToken.kind === SyntaxKind.EqualsToken);
	return own || node.forEachChild(acts) === true;
}

function looks(node: Node): boolean {
	return isPropertyAccessExpression(node) || isBinaryExpression(node) || node.forEachChild(looks) === true;
}

// Whether a helper only looks into the values that it takes: `(order) => order.lines.map((line) => line.name)`.
export function pureReader(helper: Node): boolean {
	return !DELAYED.test(helper.getText()) && looks(helper) && !acts(helper);
}
