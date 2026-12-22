import { inspect } from "node:util";
import { Cause, Effect, Logger } from "effect";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { redactingLogger } from "#adapters/redactingLogger.ts";

export const redactedLog = storyKit({
	*create() {
		const logged = yield* logRecorder;
		return { logged };
	},
	name: "redacting logger",
	stages: [],
	verbs: (state, story) => ({
		logFault: (message: string, fault: unknown) => {
			story.tell("the application logs a failure with a password annotation through the redacting logger");
			return Effect.logError(message, Cause.fail(fault)).pipe(
				Effect.annotateLogs({ password: "annotation-plaintext", requestId: "request-7" }),
				Effect.provide(Logger.layer([redactingLogger(state.logged.logger)])),
			);
		},
		loggedLines: () =>
			Effect.sync(() => state.logged.logs.map(({ annotations, cause, message }) => inspect({ annotations, cause, message }, { depth: null }))),
	}),
});
