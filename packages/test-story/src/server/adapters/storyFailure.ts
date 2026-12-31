import * as Effect from "effect/Effect";
import type { TestContext } from "vitest";
import type { FailedTest } from "#server/adapters/failureReport.ts";
import { projectFrames } from "#server/adapters/projectFrames.ts";
import { describeFailure } from "#server/render.ts";

export type FailureContext = Pick<TestContext, "onTestFailed" | "task">;

export interface StoryReport {
	readonly at: string | undefined;
	readonly text: string;
}

interface ReportedError {
	cause?: ReportedError | undefined;
	stack?: string | undefined;
}

// Vitest prints every frame it is given, and those of Effect and of this package outnumber the story's own.
function keepProjectFrames(error: ReportedError, at?: string): void {
	const frames = projectFrames(error.stack ?? "").filter((line) => line !== at);
	const kept = at === undefined ? frames : [...frames, at];
	if (kept.length > 0) {
		error.stack = ["Error", ...kept].join("\n");
	}
	if (typeof error.cause === "object") {
		keepProjectFrames(error.cause);
	}
}

export const reportOnFailure = Effect.fnUntraced(function* (
	{ onTestFailed, task }: FailureContext,
	report: (test: FailedTest) => Effect.Effect<StoryReport, never, unknown>,
) {
	const run = Effect.runPromiseWith(yield* Effect.context<unknown>());
	onTestFailed(async ({ task: failedTask }) => {
		const failure = failedTask.result?.errors?.[0];
		if (failure !== undefined) {
			const { at, text } = await run(report({ file: task.file.filepath, name: task.name, stack: failure.stack }));
			failure.message = `${failure.message || describeFailure({ ...failure, message: "" })}\n\n${text}`;
			keepProjectFrames(failure, at);
		}
	});
});
