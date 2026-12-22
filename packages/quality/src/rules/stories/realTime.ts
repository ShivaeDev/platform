import {
	type CallExpression,
	type ElementAccessExpression,
	type Expression,
	isElementAccessExpression,
	isIdentifier,
	isNewExpression,
	isPropertyAccessExpression,
	type NewExpression,
	type PropertyAccessExpression,
} from "@typescript/native/ast";
import { rejectingTimer } from "#rules/stories/failureDeadline.ts";
import type { ImportBinding } from "#ts7/rules/stories/importBindings.ts";
import { memberName, unwrapped } from "#ts7/rules/stories/syntax.ts";

const TIMERS = new Set(["setTimeout", "setInterval", "requestAnimationFrame"]);
const TIMER_MODULES = new Set(["node:timers", "timers", "node:timers/promises", "timers/promises"]);

function globalName(expression: Expression): string | undefined {
	const value = unwrapped(expression);
	if (isIdentifier(value)) {
		return value.text;
	}
	if (isPropertyAccessExpression(value) || isElementAccessExpression(value)) {
		const receiver = globalName(value.expression);
		return receiver === "globalThis" || receiver === "window" || receiver === "global" ? memberName(value) : undefined;
	}
	return undefined;
}

export function realTime(call: CallExpression | NewExpression, bindings: ReadonlyMap<string, ImportBinding>): boolean {
	const callee = unwrapped(call.expression);
	const name = globalName(callee);
	if (name === "Date") {
		return !isNewExpression(call) || (call.arguments?.length ?? 0) === 0;
	}
	if (isNewExpression(call)) {
		return false;
	}
	if (name !== undefined && TIMERS.has(name)) {
		return name !== "setTimeout" || !rejectingTimer(call);
	}
	if (isIdentifier(callee)) {
		const binding = bindings.get(callee.text);
		return binding !== undefined && TIMER_MODULES.has(binding.module) && TIMERS.has(binding.imported) && !rejectingTimer(call);
	}
	if (!(isPropertyAccessExpression(callee) || isElementAccessExpression(callee))) {
		return false;
	}
	return timedMember(call, callee, bindings);
}

function bindingOf(expression: Expression, bindings: ReadonlyMap<string, ImportBinding>): ImportBinding | undefined {
	const value = unwrapped(expression);
	if (isIdentifier(value)) {
		return bindings.get(value.text);
	}
	return isPropertyAccessExpression(value) || isElementAccessExpression(value) ? bindingOf(value.expression, bindings) : undefined;
}

function timedMember(
	call: CallExpression,
	callee: PropertyAccessExpression | ElementAccessExpression,
	bindings: ReadonlyMap<string, ImportBinding>,
): boolean {
	const receiver = unwrapped(callee.expression);
	const member = memberName(callee);
	const owner = globalName(receiver);
	if ((owner === "Date" || owner === "performance") && member === "now") {
		return true;
	}
	const binding = bindingOf(receiver, bindings);
	if (binding !== undefined && TIMER_MODULES.has(binding.module)) {
		return (
			(TIMERS.has(member ?? "") && !rejectingTimer(call))
			|| ((binding.imported === "scheduler" || memberName(receiver) === "scheduler") && member === "wait")
		);
	}
	if (binding?.module === "node:perf_hooks" || binding?.module === "perf_hooks") {
		return member === "now";
	}
	if (owner === "process" || binding?.module === "node:process") {
		return member === "hrtime";
	}
	return member === "bigint" && memberName(receiver) === "hrtime";
}
