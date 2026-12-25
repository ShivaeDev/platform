import {
	type CallExpression,
	isBinaryExpression,
	isCallExpression,
	isDeleteExpression,
	isIdentifier,
	isNewExpression,
	isPostfixUnaryExpression,
	isPrefixUnaryExpression,
	type Node,
	SyntaxKind,
} from "typescript/ast";

// The methods that only read the value they are called on, the matchers of Vitest, and the functions that take a part of a page.
const READS =
	/(?:^within|\.(?:at|closest|escape|every|filter|find|findLast|flatMap|from|get|has|includes|join|map|objectContaining|replace|slice|some|split|startsWith|stringContaining|toLowerCase|toUpperCase))$/u;
// `store.getState()`, `getActivePlan()`, `requireOrder(id)` and `screen.getByRole("button")`: a getter hands out what is there.
const GETTER = /(?:^|\.)(?:find|get|query|require)[A-Z]\w*$/u;
const DELAYED = /^(?:async|function\*)/u;
const VALUES: ReadonlySet<string> = new Set(["Error", "Map", "RegExp", "Set", "URL"]);
const COUNTS: ReadonlySet<SyntaxKind> = new Set([SyntaxKind.MinusMinusToken, SyntaxKind.PlusPlusToken]);

function reads({ expression }: CallExpression, readers: ReadonlySet<string>): boolean {
	const called = expression.getText();
	return READS.test(called) || GETTER.test(called) || (isIdentifier(expression) && readers.has(called));
}

function writes(node: Node): boolean {
	if (isBinaryExpression(node)) {
		const { kind } = node.operatorToken;
		return kind >= SyntaxKind.FirstAssignment && kind <= SyntaxKind.LastAssignment;
	}
	return isDeleteExpression(node) || ((isPostfixUnaryExpression(node) || isPrefixUnaryExpression(node)) && COUNTS.has(node.operator));
}

function acts(node: Node, readers: ReadonlySet<string>): boolean {
	const own = (isNewExpression(node) && !VALUES.has(node.expression.getText())) || (isCallExpression(node) && !reads(node, readers)) || writes(node);
	return own || node.forEachChild((child) => acts(child, readers)) === true;
}

export function pureHelper(helper: Node, readers: ReadonlySet<string>): boolean {
	return !(DELAYED.test(helper.getText()) || acts(helper, readers));
}
