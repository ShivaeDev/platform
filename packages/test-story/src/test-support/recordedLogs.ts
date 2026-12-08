import { Cause, Effect, Exit, References, Scope } from "effect";
import { logRecorder } from "#server/logRecorder.ts";
import { storyKit } from "#server/storyKit.ts";

export const recordedLogs = storyKit({
	*create() {
		const lifetime = yield* Scope.fork(yield* Scope.Scope);
		const recorder = yield* logRecorder.pipe(Scope.provide(lifetime));
		const spans: string[] = [];
		return { lifetime, recorder, spans };
	},
	name: "log recorder",
	stages: [],
	verbs: ({ lifetime, recorder, spans }, story) => ({
		failureLogged: (message: string, failure: string) => {
			story.tell(`the code logs "${message}" at error with the failure "${failure}"`);
			return Effect.logError(message, Cause.fail(failure)).pipe(Effect.provide(recorder.layer));
		},
		logs: (message: string, annotation?: readonly [string, string]) => {
			story.tell(
				annotation === undefined ? `the code logs "${message}" at debug` : `the code logs "${message}" at debug with ${annotation.join("=")}`,
			);
			const line = Effect.logDebug(message);
			return (annotation === undefined ? line : line.pipe(Effect.annotateLogs(annotation[0], annotation[1]))).pipe(
				Effect.provide(recorder.layer),
				Effect.provideService(References.MinimumLogLevel, "Debug"),
			);
		},
		logsDebugAtDefaultLevel: (message: string) => {
			story.tell(`the code logs "${message}" at debug under Effect's default minimum level`);
			return Effect.logDebug(message).pipe(Effect.provide(recorder.layer));
		},
		logsInsideSpan: (message: string, span: string) => {
			story.tell(`the code logs "${message}" inside the span ${span}`);
			return Effect.logInfo(message).pipe(
				Effect.andThen(Effect.currentSpan),
				Effect.tap((current) => Effect.sync(() => spans.push(current.traceId))),
				Effect.asVoid,
				Effect.withSpan(span),
				Effect.provide(recorder.layer),
			);
		},
		messages: recorder.messages,
		recorded: () =>
			Effect.sync(() =>
				recorder.logs.map(({ annotations, cause, level, message, traceId }) => ({
					annotations,
					failures: Cause.prettyErrors(cause).map((error) => error.message),
					level,
					message,
					traceId,
				})),
			),
		recorderScopeCloses: () => {
			story.tell("the scope that acquired the recorder closes");
			return Scope.close(lifetime, Exit.void);
		},
		spanTraceIds: () => Effect.sync(() => [...spans]),
	}),
});
