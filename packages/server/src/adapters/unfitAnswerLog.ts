import { Cause, Effect, ErrorReporter, Option } from "effect";
import { callerLogged } from "@shivaedev/identity/server/callerLogged.ts";

// Only an answer fails under "value". A crash fails under "cause" and a stream's item under its index, and the call's own tracing has logged both.
const UNFIT_ANSWER = /^Failed to encode response for RPC "(?<method>[^"]+)"[\s\S]*\n {2}at \["value"\]/u;

const logUnfitAnswer = Effect.fnUntraced(function* (method: string, cause: Cause.Cause<unknown>) {
	const span = yield* Effect.option(Effect.currentSpan);
	const requestId = Option.map(span, ({ attributes }) => attributes.get("request.id"));
	yield* Effect.annotateLogs(callerLogged(Effect.logError("RPC defect", cause)), {
		requestId: Option.getOrUndefined(requestId),
		"rpc.method": method,
	});
});

// Effect encodes an answer after the call's tracing has ended and only reports one that does not fit its schema, so the host logs it here.
export const unfitAnswerLog = ErrorReporter.layer(
	[
		ErrorReporter.make(({ cause, fiber }) => {
			const method = UNFIT_ANSWER.exec(String(Cause.squash(cause)))?.groups?.method;
			if (method !== undefined) {
				Effect.runSyncWith(fiber.context)(logUnfitAnswer(method, cause));
			}
		}),
	],
	{ mergeWithExisting: true },
);
