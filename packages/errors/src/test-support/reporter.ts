import { inspect } from "node:util";
import { Cause, Context, Effect, ErrorReporter, Logger } from "effect";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { redactingLogger } from "#adapters/redactingLogger.ts";
import { redactingErrorReporter } from "#redactCause.ts";

class RequestDetails extends Context.Service<RequestDetails, { readonly password: string }>()("@shivaedev/errors/test/RequestDetails") {}

interface Report {
	readonly defects: readonly unknown[];
	readonly failures: readonly unknown[];
	readonly requestDetails: readonly unknown[];
	readonly text: string;
}

export const reporter = storyKit({
	*create() {
		const reports: Report[] = [];
		const logged = yield* logRecorder;
		return { logged, reports };
	},
	name: "redacting error reporter and logger",
	stages: [],
	verbs: (state, story) => {
		const recording: ErrorReporter.ErrorReporter = {
			[ErrorReporter.TypeId]: ErrorReporter.TypeId,
			report: ({ cause }) => {
				state.reports.push({
					defects: cause.reasons.flatMap((reason) => (Cause.isDieReason(reason) ? [reason.defect] : [])),
					failures: cause.reasons.flatMap((reason) => (Cause.isFailReason(reason) ? [reason.error] : [])),
					requestDetails: cause.reasons.map((reason) => Context.getOrUndefined(Cause.reasonAnnotations(reason), RequestDetails)),
					text: inspect(cause, { depth: null }),
				});
			},
		};
		return {
			logFault: (message: string, fault: unknown) => {
				story.tell("the application logs a failure with a password annotation through the redacting logger");
				return Effect.logError(message, Cause.fail(fault)).pipe(
					Effect.annotateLogs({ password: "annotation-plaintext", requestId: "request-7" }),
					Effect.provide(Logger.layer([redactingLogger(state.logged.logger)])),
				);
			},
			loggedLines: () =>
				Effect.sync(() => state.logged.logs.map(({ annotations, cause, message }) => inspect({ annotations, cause, message }, { depth: null }))),
			recordedReports: () => Effect.sync(() => [...state.reports]),
			reportFault: (kind: "failure" | "defect", value: unknown) => {
				story.tell(`the application reports a ${kind} with request details`);
				return (kind === "failure" ? Effect.fail(value) : Effect.die(value)).pipe(
					Effect.catchCause((cause) =>
						ErrorReporter.report(Cause.annotate(cause, Context.make(RequestDetails, { password: "annotation-plaintext" }))),
					),
					Effect.provide(ErrorReporter.layer([redactingErrorReporter(recording)])),
				);
			},
		};
	},
});
