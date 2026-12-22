import {
	type CallExpression,
	type ConciseBody,
	type Expression,
	isArrowFunction,
	isBlock,
	isCallExpression,
	isExpressionStatement,
	isFunctionExpression,
	isIdentifier,
	isNewExpression,
	isPropertyAccessExpression,
	isReturnStatement,
	type Node,
} from "@typescript/native/ast";
import { bindsModule } from "#rules/stories/bindsModule.ts";
import type { ImportBinding } from "#ts7/rules/stories/importBindings.ts";
import { memberName, unwrapped } from "#ts7/rules/stories/syntax.ts";

function terminal(body: ConciseBody): Expression | undefined {
	if (!isBlock(body)) {
		return unwrapped(body);
	}
	const last = body.statements.at(-1);
	return last !== undefined && (isReturnStatement(last) || isExpressionStatement(last)) ? last.expression : undefined;
}

function fails(expression: Expression, bindings: ReadonlyMap<string, ImportBinding>): boolean {
	const value = unwrapped(expression);
	if (isArrowFunction(value) || isFunctionExpression(value)) {
		const result = terminal(value.body);
		return result !== undefined && fails(result, bindings);
	}
	if (!(isCallExpression(value) && isPropertyAccessExpression(value.expression))) {
		return false;
	}
	const receiver = value.expression.expression;
	return (
		isIdentifier(receiver) && bindsModule(bindings.get(receiver.text), "Effect", ["effect"]) && ["die", "fail"].includes(value.expression.name.text)
	);
}

export function failingSleep(call: CallExpression, bindings: ReadonlyMap<string, ImportBinding>): boolean {
	const access = call.parent;
	const pipe = access.parent;
	if (!(isPropertyAccessExpression(access) && access.name.text === "pipe" && isCallExpression(pipe) && pipe.arguments.length === 1)) {
		return false;
	}
	const step = pipe.arguments[0];
	if (step === undefined || !isCallExpression(step) || memberName(step.expression) !== "andThen") {
		return false;
	}
	const receiver = isPropertyAccessExpression(step.expression) ? step.expression.expression : undefined;
	return (
		receiver !== undefined
		&& isIdentifier(receiver)
		&& bindsModule(bindings.get(receiver.text), "Effect", ["effect"])
		&& step.arguments.length === 1
		&& step.arguments[0] !== undefined
		&& fails(step.arguments[0], bindings)
	);
}

function rejectionName(call: CallExpression): string | undefined {
	for (let node: Node | undefined = call.parent; node !== undefined; node = node.parent) {
		if (
			(isArrowFunction(node) || isFunctionExpression(node))
			&& isNewExpression(node.parent)
			&& isIdentifier(node.parent.expression)
			&& node.parent.expression.text === "Promise"
		) {
			const name = node.parameters[1]?.name;
			return name !== undefined && isIdentifier(name) ? name.text : undefined;
		}
	}
	return undefined;
}

export function rejectingTimer(call: CallExpression): boolean {
	const reject = rejectionName(call);
	const callback = call.arguments[0];
	if (reject === undefined || callback === undefined) {
		return false;
	}
	const body = isArrowFunction(callback) || isFunctionExpression(callback) ? terminal(callback.body) : callback;
	return (
		body !== undefined
		&& ((isIdentifier(body) && body.text === reject) || (isCallExpression(body) && isIdentifier(body.expression) && body.expression.text === reject))
	);
}
