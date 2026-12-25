import { Effect } from "effect";
import { isCallExpression, isNewExpression, isWhileStatement, isYieldExpression, type Node, type SourceFile } from "typescript/ast";
import { isTestSupport } from "#naming/testName.ts";
import { defineRule } from "#rule.ts";
import { calledName } from "#rules/stories/calledName.ts";
import { eventConsumption, repeatedEventConsumption } from "#rules/stories/eventConsumption.ts";
import { type ImportBindings, importBindings } from "#rules/stories/importBindings.ts";
import { realTime } from "#rules/stories/realTime.ts";
import { storyWaitSources } from "#rules/stories/sources.ts";
import { nodesWhere, syntaxFindings } from "#rules/stories/syntax.ts";

const MESSAGE =
	"Waits on time in a story or reachable test-support: a sleep, a real timer, a wall-clock read such as Date.now() or Effect.runSync(DateTime.now), polling with repeated reads or waitFor, or fake timers and clock adjustments in the spec. Settle on the engine's own signal through a kit verb, such as a Deferred the engine completes, story.runUntil, screenDriver's settle() or navigatedAway() for a page departure. A deadline bounds a failure but does not prove completion; reaching it must fail the story. When time passing is the behaviour, name it in a kit verb that advances TestClock, or Vitest's fake timers for an engine that reads the timers of JavaScript. A story that starts at the time of the run, as with clock: Effect.runSync(DateTime.now), passes or fails by the hour and the date: give the clock a fixed DateTime, and wrap work of a library that reads Date in withControlledDate from @shivaedev/test-story/server/adapters/withControlledDate.ts.";

const TIMED = /^(?:Effect\.sleep|vi\.(?:waitFor|waitUntil))$/u;
const CLOCK_CHANGE = /^(?:TestClock\.(?:adjust|setTime)|vi\.(?:useFakeTimers|advanceTimers\w*|run\w+Timers\w*|setSystemTime))$/u;

function timed(node: Node, bindings: ImportBindings, support: boolean): boolean {
	if (!isCallExpression(node)) {
		return isNewExpression(node) && realTime(node, bindings);
	}
	const name = calledName(node) ?? "";
	return (
		TIMED.test(name)
		|| realTime(node, bindings)
		|| (name === "Effect.repeat" && !repeatedEventConsumption(node))
		|| (!support && CLOCK_CHANGE.test(name))
	);
}

function hasTimed(node: Node, bindings: ImportBindings, support: boolean): boolean {
	return timed(node, bindings, support) || node.forEachChild((child) => hasTimed(child, bindings, support)) === true;
}

function readsInCondition(node: Node): boolean {
	return isYieldExpression(node) || node.forEachChild(readsInCondition) === true;
}

function timedWaits(source: SourceFile, support: boolean): readonly Node[] {
	const bindings = importBindings(source);
	return nodesWhere(
		source,
		(node) =>
			timed(node, bindings, support)
			|| (isWhileStatement(node) && readsInCondition(node.expression) && !eventConsumption(node) && !hasTimed(node, bindings, support)),
	);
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
