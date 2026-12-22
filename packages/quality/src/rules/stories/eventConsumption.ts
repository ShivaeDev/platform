import { type CallExpression, isCallExpression, type Node } from "@typescript/native/ast";
import { calledName } from "#rules/stories/calledName.ts";

const EVENTS = new Set(["Deferred.await", "Fiber.join", "Queue.take", "untilTimer"]);

export function eventConsumption(node: Node): boolean {
	return (isCallExpression(node) && EVENTS.has(calledName(node) ?? "")) || node.forEachChild(eventConsumption) === true;
}

export function repeatedEventConsumption(call: CallExpression): boolean {
	const { parent } = call;
	return eventConsumption(call) || (isCallExpression(parent) && eventConsumption(parent.expression));
}
