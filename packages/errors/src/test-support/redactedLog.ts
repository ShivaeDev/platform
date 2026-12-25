import { inspect } from "node:util";
import { Cause, Data, Effect, Logger } from "effect";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { redactingLogger } from "#adapters/redactingLogger.ts";

function isPersonal(key: string) {
	return key === "name" || key === "message";
}

class PersonRefused extends Data.TaggedError("PersonRefused")<{ readonly cause: unknown; readonly message: string; readonly name: string }> {}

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
			Effect.sync(() =>
				state.logged.logs.map(
					({ annotations, cause, message }) => `${inspect({ annotations, cause, message }, { depth: null })}\n${Cause.pretty(cause)}`,
				),
			),
		logRefusedPerson: (person: { readonly message: string; readonly name: string }) => {
			story.tell("a host whose models mark a name and a message logs a failure that carries a person");
			return Effect.fail(new PersonRefused({ ...person, cause: new TypeError(person.message) })).pipe(
				Effect.withSpan("savePerson"),
				Effect.catchCause((cause) => Effect.logError("Person refused", cause)),
				Effect.provide(
					Logger.layer([
						redactingLogger(
							redactingLogger(state.logged.logger, () => isPersonal),
							() => isPersonal,
						),
					]),
				),
			);
		},
	}),
});
