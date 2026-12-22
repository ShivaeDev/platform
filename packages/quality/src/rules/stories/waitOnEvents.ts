import {
	type CallExpression,
	type Expression,
	type Identifier,
	isCallExpression,
	isIdentifier,
	isNewExpression,
	isPropertyAccessExpression,
	isWhileStatement,
	isYieldExpression,
	type Node,
	type SourceFile,
} from "@typescript/native/ast";
import { Effect } from "effect";
import { isTestSupport } from "#naming/testName.ts";
import { defineRule } from "#rule.ts";
import { bindsModule } from "#rules/stories/bindsModule.ts";
import { eventConsumption, repeatedEventConsumption } from "#rules/stories/eventConsumption.ts";
import { failingSleep } from "#rules/stories/failureDeadline.ts";
import { realTime } from "#rules/stories/realTime.ts";
import { storyWaitSources } from "#rules/stories/sources.ts";
import { type ImportBinding, importBindings } from "#ts7/rules/stories/importBindings.ts";
import { memberName, syntaxFindings, unwrapped } from "#ts7/rules/stories/syntax.ts";

const MESSAGE =
	"Waits on time in a story or reachable test-support: a sleep, a real timer, a wall-clock read such as Date.now(), polling with repeated reads or waitFor, fake timers or a clock adjustment in the spec. Settle on the engine's own signal through a kit verb, such as a Deferred the engine completes, story.runUntil, screenDriver's settle() or navigatedAway() for a page departure. A deadline bounds a failure but does not prove completion; reaching it must fail the story. When time passing is the behaviour, name it in a kit verb that advances TestClock.";

const VI_TIMING = /^(?:useFakeTimers|advanceTimers\w*|runAllTimers\w*|runOnlyPendingTimers\w*|runAllTicks|setSystemTime|waitFor|waitUntil)$/u;
const REPEATED_READS = new Set(["repeat", "repeatUntil", "repeatWhile"]);
const CLOCK_CHANGES = new Set(["adjust", "setTime"]);

function receiverOf(callee: Expression): Identifier | undefined {
	const receiver = isPropertyAccessExpression(callee) ? unwrapped(callee.expression) : undefined;
	return receiver !== undefined && isIdentifier(receiver) ? receiver : undefined;
}

function vitestTiming(receiver: Identifier, bindings: ReadonlyMap<string, ImportBinding>): boolean {
	const binding = bindings.get(receiver.text);
	return binding === undefined ? receiver.text === "vi" : bindsModule(binding, "vi", ["vitest", "@effect/vitest"]);
}

function timedWait(call: CallExpression, bindings: ReadonlyMap<string, ImportBinding>, support: boolean): boolean {
	const callee = unwrapped(call.expression);
	if (isIdentifier(callee)) {
		const binding = bindings.get(callee.text);
		return (binding?.module === "effect/Effect" && binding.imported === "sleep" && !failingSleep(call, bindings)) || realTime(call, bindings);
	}
	const member = memberName(callee) ?? "";
	const receiver = receiverOf(callee);
	if (receiver === undefined) {
		return realTime(call, bindings);
	}
	const binding = bindings.get(receiver.text);
	return (
		realTime(call, bindings)
		|| (member === "sleep" && bindsModule(binding, "Effect", ["effect"]) && !failingSleep(call, bindings))
		|| (REPEATED_READS.has(member) && bindsModule(binding, "Effect", ["effect"]) && !repeatedEventConsumption(call, bindings))
		|| (VI_TIMING.test(member) && vitestTiming(receiver, bindings))
		|| (!support && CLOCK_CHANGES.has(member) && bindsModule(binding, "TestClock", ["effect/testing"]))
	);
}

function hasTimedCall(node: Node, bindings: ReadonlyMap<string, ImportBinding>, support: boolean): boolean {
	return (
		(isCallExpression(node) && timedWait(node, bindings, support))
		|| (isNewExpression(node) && realTime(node, bindings))
		|| node.forEachChild((child) => hasTimedCall(child, bindings, support)) === true
	);
}

function readsInCondition(node: Node): boolean {
	return isYieldExpression(node) || node.forEachChild(readsInCondition) === true;
}

function timedWaits(source: SourceFile, support: boolean): readonly Node[] {
	const bindings = importBindings(source);
	const found: Node[] = [];
	function visit(node: Node): void {
		if (
			(isCallExpression(node) && timedWait(node, bindings, support))
			|| (isNewExpression(node) && realTime(node, bindings))
			|| (isWhileStatement(node) && readsInCondition(node.expression) && !eventConsumption(node, bindings) && !hasTimedCall(node, bindings, support))
		) {
			found.push(node);
		}
		node.forEachChild(visit);
	}
	visit(source);
	return found;
}

export const waitOnEvents = defineRule({
	check: (inputs) =>
		Effect.flatMap(storyWaitSources(inputs), (sources) =>
			syntaxFindings(sources, (source) => timedWaits(source, isTestSupport(source.fileName.slice(1))), MESSAGE),
		),
	description: "Stories and reachable test-support settle on the engine's own signals; controlled clock advances belong in kit verbs.",
	id: "tests/wait-on-events",
	registrable: false,
});
