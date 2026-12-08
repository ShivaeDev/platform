import { Cause, Effect, Exit, Fiber, References, Scope } from "effect";
import type { RecordedLog } from "#server/logRecorder.ts";
import { logRecorder } from "#server/logRecorder.ts";
import { storyKit } from "#server/storyKit.ts";

export const recordedLogs = storyKit({
	*create() {
		const lifetime = yield* Scope.fork(yield* Scope.Scope);
		const recorder = yield* logRecorder.pipe(Scope.provide(lifetime));
		const spans: { spanId: string; traceId: string }[] = [];
		const waits: Fiber.Fiber<RecordedLog, unknown>[] = [];
		return { lifetime, recorder, spans, waits };
	},
	name: "log recorder",
	stages: [],
	verbs: ({ lifetime, recorder, spans, waits }, story) => ({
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
		logsInsideLogSpan: (message: string, label: string) => {
			story.tell(`the code logs "${message}" inside the log span ${label}`);
			return Effect.logInfo(message).pipe(Effect.withLogSpan(label), Effect.provide(recorder.layer));
		},
		logsInsideSpan: (message: string, span: string) => {
			story.tell(`the code logs "${message}" inside the span ${span}`);
			return Effect.logInfo(message).pipe(
				Effect.andThen(Effect.currentSpan),
				Effect.tap(({ spanId, traceId }) => Effect.sync(() => spans.push({ spanId, traceId }))),
				Effect.asVoid,
				Effect.withSpan(span),
				Effect.provide(recorder.layer),
			);
		},
		messages: recorder.messages,
		recorded: () =>
			Effect.sync(() =>
				recorder.logs.map(({ annotations, cause, level, logSpans, message, spanId, traceId }) => ({
					annotations,
					failures: Cause.prettyErrors(cause).map((error) => error.message),
					level,
					logSpans: Object.keys(logSpans),
					message,
					spanId,
					traceId,
				})),
			),
		recorderScopeCloses: () => {
			story.tell("the scope that acquired the recorder closes");
			return Scope.close(lifetime, Exit.void);
		},
		spans: () => Effect.sync(() => [...spans]),
		waitedLine: () =>
			Effect.gen(function* () {
				const wait = waits.shift();
				if (wait === undefined) {
					return yield* Effect.die(new Error("Start a wait with waitsForLine before reading the line it waited for."));
				}
				const exit = yield* Fiber.await(wait);
				return Exit.isSuccess(exit) ? exit.value.message : `the wait failed: ${Cause.prettyErrors(exit.cause)[0]?.message.split("\n")[0]}`;
			}),
		waitsForLine: (message: string, deadline: `${number} millis` | `${number} seconds` = "2 seconds") => {
			story.tell(`a kit starts waiting up to ${deadline} until the recorder holds "${message}"`);
			return Effect.gen(function* () {
				waits.push(
					yield* recorder.untilLogged((log) => log.message === message, { name: `${message} logged`, timeout: deadline }).pipe(Effect.forkScoped),
				);
				yield* Effect.yieldNow;
			});
		},
	}),
});
