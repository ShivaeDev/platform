import { type CallExpression, isNewExpression, type NewExpression } from "@typescript/native/ast";
import { calledName } from "#rules/stories/calledName.ts";
import type { ImportBindings } from "#rules/stories/importBindings.ts";
import { rejectingTimer } from "#rules/stories/rejectingTimer.ts";

const CLOCK_READS = new Set(["Date.now", "performance.now"]);
const TIMER = /^(?:(?:globalThis|window)\.)?(?:setTimeout|setInterval|requestAnimationFrame)$/u;

export function realTime(call: CallExpression | NewExpression, bindings: ImportBindings): boolean {
	const name = calledName(call) ?? "";
	if (isNewExpression(call)) {
		return name === "Date" && call.arguments?.length === 0;
	}
	return CLOCK_READS.has(name) || (TIMER.test(bindings.get(name)?.imported ?? name) && !rejectingTimer(call));
}
