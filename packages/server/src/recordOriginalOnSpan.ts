import { Cause, Clock, Effect, Predicate } from "effect";
import { redactDiagnosticCause } from "@shivaedev/errors/redactCause.ts";
import { InternalServerError } from "@shivaedev/errors/taxonomy.ts";
import { RedactionPolicy, redactionForTrace } from "#RedactionPolicy.ts";
import { requestPathMask } from "#requestPathMask.ts";

function originals(answer: Cause.Cause<unknown>) {
	return answer.reasons.flatMap((reason) =>
		Cause.isFailReason(reason)
		&& reason.error instanceof InternalServerError
		&& Predicate.hasProperty(reason.error, "cause")
		&& Cause.isCause(reason.error.cause)
			? [reason.error.cause]
			: [],
	);
}

// The RPC span ends with the boundary's public answer, so the original failure the answer carries is recorded on it first, masked by the host's policy for this RPC.
export function recordOriginalOnSpan(answer: Cause.Cause<unknown>) {
	return Effect.all([Effect.currentSpan, RedactionPolicy, Clock.currentTimeNanos, Effect.context<never>()]).pipe(
		Effect.flatMap(([span, policy, time, context]) => {
			const mask = requestPathMask(context, redactionForTrace(policy, span.attributes.get("rpc.method")));
			return Effect.forEach(
				originals(answer).flatMap((cause) => Cause.prettyErrors(redactDiagnosticCause(cause, mask), { includeCauseInStack: true })),
				(error) =>
					Effect.sync(() =>
						span.event("exception", time, { "exception.message": error.message, "exception.stacktrace": error.stack, "exception.type": error.name }),
					),
				{ discard: true },
			);
		}),
		Effect.ignore,
	);
}
