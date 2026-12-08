import { Cause, Effect } from "effect";
import type { RecordedLog } from "@shivaedev/test-story/server/logRecorder.ts";
import { PgBossError } from "#server/error.ts";
import { failureOf } from "#test/failureOf.ts";
import type { DatabaseEngine } from "#test/postgres/databaseEngine.ts";

// Every runtime logs into the engine's one recorder, so this annotation tells their lines apart without changing their order.
const RUNTIME = "story.runtime";

export function underRuntime<A, E, R>(runtime: string, effect: Effect.Effect<A, E, R>) {
	return Effect.annotateLogs(effect, RUNTIME, runtime);
}

export function runtimeOf({ annotations }: RecordedLog): unknown {
	return annotations[RUNTIME];
}

export function annotationsOf({ annotations }: RecordedLog): Readonly<Record<string, unknown>> {
	return Object.fromEntries(Object.entries(annotations).filter(([key]) => key !== RUNTIME));
}

export function messageOf({ cause, message }: RecordedLog): unknown {
	if (Array.isArray(message) && message.length === 0 && cause.reasons.length > 0) {
		const error = Cause.squash(cause);
		return error instanceof Error ? error.message : String(error);
	}
	return message instanceof PgBossError ? failureOf(message) : message;
}

// The timeline keeps only the events that are not log lines, each with how many lines were recorded before it, and weaves the lines back in.
export function timelineLines(engine: DatabaseEngine): string[] {
	const logs = engine.logs.logs;
	const lines: string[] = [];
	let woven = 0;
	function weaveUntil(count: number) {
		for (; woven < count; woven += 1) {
			const log = logs[woven];
			if (log !== undefined) {
				lines.push(`${String(runtimeOf(log))}: ${String(messageOf(log))}`);
			}
		}
	}
	for (const { line, loggedBefore } of engine.timeline) {
		weaveUntil(loggedBefore);
		lines.push(line);
	}
	weaveUntil(logs.length);
	return lines;
}
