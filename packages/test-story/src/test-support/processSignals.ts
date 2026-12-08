import { PassThrough } from "node:stream";
import { type Duration, Effect, Exit, Scope } from "effect";
import { lineSignals } from "#server/lineSignals.ts";
import { storyKit } from "#server/storyKit.ts";
import { background } from "#test/attempt.ts";
import { drivenClock } from "#test/drivenClock.ts";

export const processSignals = storyKit({
	*create() {
		const pipes = yield* Effect.acquireRelease(
			Effect.sync(() => ({ stderr: new PassThrough(), stdout: new PassThrough() })),
			(opened) =>
				Effect.sync(() => {
					opened.stdout.destroy();
					opened.stderr.destroy();
				}),
		);
		const scope = yield* Scope.fork(yield* Scope.Scope);
		const stdout = yield* lineSignals(pipes.stdout).pipe(Effect.provideService(Scope.Scope, scope));
		const stderr = yield* lineSignals(pipes.stderr).pipe(Effect.provideService(Scope.Scope, scope));
		return { clock: yield* drivenClock, pipes, scope, stderr, stdout };
	},
	name: "process signals",
	stages: ["ready"],
	verbs: ({ clock, pipes, scope, stderr, stdout }, story) => {
		const running = background();
		function waitsForLine(text: string, channel: "stdout" | "stderr" = "stdout", timeout?: Duration.Input) {
			story.tell(`wait for ${channel} line "${text}"`);
			const wait = { stderr, stdout }[channel].untilLine((line) => line === text, {
				name: `${channel} line "${text}"`,
				timeout: timeout ?? "5 seconds",
			});
			return timeout === undefined ? clock.run(wait) : clock.drive(wait);
		}
		return {
			closesReaders: () => {
				story.tell("the output readers scope closes");
				return Scope.close(scope, Exit.void);
			},
			finished: running.finished,
			outputs: (pieces: readonly (string | readonly number[])[], channel: "stdout" | "stderr" = "stdout", end = false) => {
				story.tell(`the process writes ${JSON.stringify(pieces)} to ${channel}${end ? " and ends it" : ""}`);
				return Effect.sync(() => {
					for (const piece of pieces) {
						pipes[channel].write(typeof piece === "string" ? piece : Buffer.from(piece));
					}
					if (end) {
						pipes[channel].end();
					}
				});
			},
			recordedLines: (channel: "stdout" | "stderr" = "stdout") => ({ stderr, stdout })[channel].lines,
			startsWaiting: (text: string, channel: "stdout" | "stderr" = "stdout") => running.starts(text, waitsForLine(text, channel), (line) => line),
			waitsForLine,
		};
	},
});
