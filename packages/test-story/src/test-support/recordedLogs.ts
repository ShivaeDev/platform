import { Cause, Effect, Exit, Fiber, Scope } from "effect";
import { logRecorder } from "#server/logRecorder.ts";
import { storyKit } from "#server/storyKit.ts";

export const recordedLogs = storyKit({
	*create() {
		const lifetime = yield* Scope.fork(yield* Scope.Scope);
		const recorder = yield* logRecorder.pipe(Scope.provide(lifetime));
		const waits: Fiber.Fiber<unknown, unknown>[] = [];
		return { lifetime, recorder, waits };
	},
	name: "log recorder",
	stages: [],
	verbs: ({ lifetime, recorder, waits }, story) => ({
		logs: (message: string) => {
			story.tell(`the code logs "${message}"`);
			return Effect.logInfo(message).pipe(Effect.provide(recorder.layer));
		},
		messages: recorder.messages,
		recorderScopeCloses: () => {
			story.tell("the scope that acquired the recorder closes");
			return Scope.close(lifetime, Exit.void);
		},
		waitedLine: () =>
			Effect.gen(function* () {
				const wait = waits.shift();
				if (wait === undefined) {
					return yield* Effect.die(new Error("Start a wait with waitsForLine before reading the line it waited for."));
				}
				const exit = yield* Fiber.await(wait);
				return Exit.isSuccess(exit) ? "the line came" : `the wait failed: ${Cause.prettyErrors(exit.cause)[0]?.message.split("\n")[0]}`;
			}),
		waitsForLine: (message: string) => {
			story.tell(`a kit starts waiting until the recorder holds "${message}"`);
			return Effect.gen(function* () {
				waits.push(
					yield* recorder.untilLogged((log) => log.message === message, { name: `${message} logged`, timeout: "2 seconds" }).pipe(Effect.forkScoped),
				);
				yield* Effect.yieldNow;
			});
		},
	}),
});
