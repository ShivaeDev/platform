import {
	type CallExpression,
	isArrowFunction,
	isBlock,
	isCallExpression,
	isExpressionStatement,
	isIdentifier,
	type Node,
} from "@typescript/native/ast";

function secondParameter(node: Node): string | undefined {
	if (!isArrowFunction(node)) {
		return node.parent === undefined ? undefined : secondParameter(node.parent);
	}
	const name = node.parameters[1]?.name;
	return name !== undefined && isIdentifier(name) ? name.text : undefined;
}

function lastStep(callback: Node): Node | undefined {
	if (!isArrowFunction(callback)) {
		return undefined;
	}
	const last = isBlock(callback.body) ? callback.body.statements.at(-1) : callback.body;
	return last !== undefined && isExpressionStatement(last) ? last.expression : last;
}

export function rejectingTimer(call: CallExpression): boolean {
	const last = call.arguments[0] === undefined ? undefined : lastStep(call.arguments[0]);
	return last !== undefined && isCallExpression(last) && isIdentifier(last.expression) && last.expression.text === secondParameter(call);
}
