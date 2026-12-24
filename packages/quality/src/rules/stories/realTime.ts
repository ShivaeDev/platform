import { type CallExpression, isNewExpression, isPropertyAccessExpression, type NewExpression, type Node } from "typescript/ast";
import { calledName } from "#rules/stories/calledName.ts";
import type { ImportBindings } from "#rules/stories/importBindings.ts";
import { rejectingTimer } from "#rules/stories/rejectingTimer.ts";

const CLOCK_READS = new Set(["Date.now", "DateTime.nowUnsafe", "performance.now"]);
const EFFECT_CLOCK_READ = /^(?:Clock\.currentTime\w*|DateTime\.now(?:AsDate|InCurrentZone)?)$/u;
const RUNNER = /^Effect\.run[A-Z]\w*$/u;
const TIMER = /^(?:(?:globalThis|window)\.)?(?:setTimeout|setInterval|requestAnimationFrame)$/u;

function readsEffectClock(node: Node): boolean {
	return (isPropertyAccessExpression(node) && EFFECT_CLOCK_READ.test(node.getText())) || node.forEachChild(readsEffectClock) === true;
}

export function realTime(call: CallExpression | NewExpression, bindings: ImportBindings): boolean {
	const name = calledName(call) ?? "";
	if (isNewExpression(call)) {
		return name === "Date" && call.arguments?.length === 0;
	}
	// An Effect run outside the story has no TestClock, so its clock is the machine's.
	return (
		CLOCK_READS.has(name)
		|| (RUNNER.test(name) && call.arguments.some(readsEffectClock))
		|| (TIMER.test(bindings.get(name)?.imported ?? name) && !rejectingTimer(call))
	);
}
