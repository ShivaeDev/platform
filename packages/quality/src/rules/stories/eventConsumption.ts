import { type CallExpression, isCallExpression, isIdentifier, isPropertyAccessExpression, type Node } from "@typescript/native/ast";
import { bindsModule } from "#rules/stories/bindsModule.ts";
import type { ImportBinding } from "#ts7/rules/stories/importBindings.ts";
import { memberName, unwrapped } from "#ts7/rules/stories/syntax.ts";

export function eventConsumption(node: Node, bindings: ReadonlyMap<string, ImportBinding>): boolean {
	if (isCallExpression(node)) {
		const callee = unwrapped(node.expression);
		if (isIdentifier(callee) && bindsModule(bindings.get(callee.text), "untilTimer", ["@shivaedev/test-story/server/watchedClock.ts"])) {
			return true;
		}
		if (isPropertyAccessExpression(callee) && isIdentifier(callee.expression)) {
			const binding = bindings.get(callee.expression.text);
			const member = memberName(callee);
			if (
				(member === "take" && bindsModule(binding, "Queue", ["effect"]))
				|| (member === "await" && bindsModule(binding, "Deferred", ["effect"]))
				|| (member === "runCollect" && bindsModule(binding, "Stream", ["effect"]))
				|| (member === "join" && bindsModule(binding, "Fiber", ["effect"]))
			) {
				return true;
			}
		}
	}
	return node.forEachChild((child) => eventConsumption(child, bindings)) === true;
}

export function repeatedEventConsumption(call: CallExpression, bindings: ReadonlyMap<string, ImportBinding>): boolean {
	if (eventConsumption(call, bindings)) {
		return true;
	}
	const parent = call.parent;
	return (
		isCallExpression(parent)
		&& parent.arguments.includes(call)
		&& isPropertyAccessExpression(parent.expression)
		&& parent.expression.name.text === "pipe"
		&& eventConsumption(parent.expression.expression, bindings)
	);
}
