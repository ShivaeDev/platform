import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import { engineSummary } from "#server/adapters/engineSummary.ts";
import { creationReport, failedLine, failureReport } from "#server/adapters/failureReport.ts";
import { type FailureContext, reportOnFailure, type StoryReport } from "#server/adapters/storyFailure.ts";
import { callSite, locate } from "#server/callSite.ts";
import { hooked } from "#server/hooked.ts";
import { runningVerb, type VerbCall } from "#server/runningVerb.ts";

export interface Line {
	// The verb that this line stands for until the verb tells a line of its own.
	readonly call?: VerbCall;
	readonly given: boolean;
	readonly site: string | undefined;
	readonly text: string;
}

export interface Refusal {
	readonly cause: unknown;
	readonly line: Line;
}

export interface Narration {
	at: string | undefined;
	calling: VerbCall | undefined;
	readonly dropCall: (call: VerbCall) => void;
	readonly lines: Line[];
	refused: Refusal | undefined;
	readonly tell: (line: string) => void;
	readonly tellAt: (line: string, site: string | undefined) => void;
	readonly tellCall: (call: VerbCall, line: string, site: string | undefined) => void;
	readonly tellTrait: (line: string, site: string | undefined, given: boolean) => Line;
	readonly visit: (site: string | undefined) => void;
}

export interface Subject<TEngine> {
	readonly engine: TEngine;
	readonly inspect: ((engine: TEngine) => unknown) | undefined;
	readonly name: string;
}

export interface TakenSubject {
	readonly inspect: unknown;
	readonly name: string;
	readonly snapshot: { readonly value: unknown } | { readonly threw: unknown };
}

export function narrateCreation(name: string, context: FailureContext) {
	return reportOnFailure(context, () => Effect.sync(() => ({ at: undefined, text: creationReport(name) })));
}

export const narrate = Effect.fnUntraced(function* <TEngine>(subject: Subject<TEngine>, context: FailureContext) {
	const { filepath } = context.task.file;
	let captured: StoryReport | undefined;
	const narration: Narration = {
		at: undefined,
		calling: undefined,
		dropCall: (call) => {
			const index = narration.lines.findLastIndex((line) => line.call === call);
			if (index !== -1) {
				narration.lines.splice(index, 1);
			}
		},
		lines: [],
		refused: undefined,
		tell: (line) => {
			narration.tellAt(line, callSite());
		},
		tellAt: (line, site) => {
			const verb = narration.calling ?? runningVerb();
			if (verb !== undefined) {
				narration.dropCall(verb);
			}
			narration.lines.push({ given: false, site, text: line });
			narration.visit(site);
		},
		tellCall: (call, text, site) => {
			const last = narration.lines.at(-1);
			if (last?.call === undefined || last.text !== text || last.site !== site) {
				narration.lines.push({ call, given: false, site, text });
			}
		},
		tellTrait: (text, site, given) => {
			const line: Line = { given, site, text };
			narration.lines.push(line);
			narration.visit(site);
			return line;
		},
		visit: (site) => {
			narration.at = locate(site, filepath) ?? narration.at;
		},
	};
	function captureFailure(stack: string | undefined) {
		const snapshotReport = hooked(() => (subject.inspect === undefined ? engineSummary(subject.engine) : subject.inspect(subject.engine))).pipe(
			Effect.matchCause({
				onFailure: (cause) => ({ threw: Cause.squash(cause) }),
				onSuccess: (value) => ({ value }),
			}),
			Effect.map((snapshot) => {
				const test = { file: filepath, name: context.task.name, stack };
				return { at: failedLine(narration, test), text: failureReport(narration, { ...subject, snapshot }, test) };
			}),
			Effect.tap((report) =>
				Effect.sync(() => {
					captured = report;
				}),
			),
		);
		return Effect.suspend(() => (captured === undefined ? snapshotReport : Effect.succeed(captured)));
	}
	yield* reportOnFailure(context, (test) => captureFailure(test.stack));
	return { captureFailure, narration };
});
