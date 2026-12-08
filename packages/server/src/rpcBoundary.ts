import { Cause, Clock, Effect, ErrorReporter, Predicate, Schema } from "effect";
import { BoundaryWording, UNEXPECTED_WORDING } from "@shivaedev/errors/BoundaryWording.ts";
import { isRetryable } from "@shivaedev/errors/infrastructure.ts";
import { redactDiagnosticCause } from "@shivaedev/errors/redactCause.ts";
import { isSensitiveKey, redactText } from "@shivaedev/errors/sensitive.ts";
import { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { RedactionPolicy, redactionForRpc } from "#RedactionPolicy.ts";

class ReportableError extends Error {
	override readonly [ErrorReporter.severity] = "Error";
}

function reportable(value: unknown) {
	const message = Predicate.isObject(value) && "message" in value ? String(value.message) : String(value);
	const reported = new ReportableError(message);
	if (Predicate.isObject(value)) {
		for (const key of Reflect.ownKeys(value)) {
			if (key === "message" || key === "stack" || key === ErrorReporter.severity) {
				continue;
			}
			const descriptor = Object.getOwnPropertyDescriptor(value, key);
			if (descriptor !== undefined) {
				Object.defineProperty(reported, key, descriptor);
			}
		}
		if ("stack" in value) {
			reported.stack = String(value.stack);
		}
	}
	return reported;
}
// The RPC span ends with the public answer, so the boundary records the original on it first, masked by the host's policy for this RPC.
function recordOnSpan(cause: Cause.Cause<unknown>) {
	return Effect.all([Effect.currentSpan, RedactionPolicy, Clock.currentTimeNanos]).pipe(
		Effect.flatMap(([span, policy, time]) =>
			Effect.forEach(
				Cause.prettyErrors(redactDiagnosticCause(cause, redactionForRpc(policy, span.attributes.get("rpc.method"))), { includeCauseInStack: true }),
				(error) =>
					Effect.sync(() =>
						span.event("exception", time, { "exception.message": error.message, "exception.stacktrace": error.stack, "exception.type": error.name }),
					),
				{ discard: true },
			),
		),
		Effect.ignore,
	);
}
function reportUnexpected(cause: Cause.Cause<unknown>): Effect.Effect<void> {
	const diagnostic = redactDiagnosticCause(cause);
	return recordOnSpan(cause).pipe(
		Effect.andThen(
			ErrorReporter.report(
				Cause.fromReasons(
					diagnostic.reasons.map((reason) => {
						if (Cause.isInterruptReason(reason)) {
							return reason;
						}
						const reported = Cause.isFailReason(reason)
							? Cause.makeFailReason(reportable(reason.error))
							: Cause.makeDieReason(reportable(reason.defect));
						return reported.annotate(Cause.reasonAnnotations(reason));
					}),
				),
			),
		),
	);
}
function infrastructureAnswer(failure: unknown, unavailable: string | undefined) {
	if (!isRetryable(failure)) {
		return undefined;
	}
	const answer = new ServiceUnavailable({ message: unavailable ?? "The service is unavailable. Try again later." });
	Object.defineProperty(answer, "cause", { configurable: true, enumerable: false, value: failure });
	return answer;
}
function declaredCause<E>(cause: Cause.Cause<unknown>, declared: (value: unknown) => value is E, unavailable: string | undefined) {
	const reasons: Cause.Reason<E>[] = [];
	const infrastructure: Cause.Reason<unknown>[] = [];
	for (const reason of cause.reasons) {
		if (Cause.isInterruptReason(reason)) {
			reasons.push(reason);
			continue;
		}
		if (!Cause.isFailReason(reason)) {
			return undefined;
		}
		const rejection = declared(reason.error) ? undefined : infrastructureAnswer(reason.error, unavailable);
		const answer = rejection ?? reason.error;
		if (!declared(answer)) {
			return undefined;
		}
		if (rejection !== undefined) {
			infrastructure.push(reason);
		}
		reasons.push(Cause.makeFailReason(answer).annotate(Cause.reasonAnnotations(reason)));
	}
	return { cause: Cause.fromReasons(reasons), infrastructure };
}
export function rpcBoundary<TSchema extends Schema.Constraint>(schema: TSchema) {
	const declared = Schema.is(schema);
	return <A, E, R>(self: Effect.Effect<A, E, R>): Effect.Effect<A, TSchema["Type"] | InternalServerError, R> =>
		Effect.catchCause(self, (cause) => {
			if (Cause.hasInterruptsOnly(cause)) {
				return Effect.failCause(Cause.fromReasons(cause.reasons.filter(Cause.isInterruptReason)));
			}
			return Effect.flatMap(BoundaryWording, (wording) => boundaryAnswer(cause, declared, wording));
		});
}

function boundaryAnswer<E>(
	cause: Cause.Cause<unknown>,
	declared: (value: unknown) => value is E,
	wording: typeof BoundaryWording.Service,
): Effect.Effect<never, E | InternalServerError> {
	const expected = declaredCause(cause, declared, wording.unavailable === undefined ? undefined : redactText(wording.unavailable, isSensitiveKey));
	if (expected !== undefined) {
		// Retryable failures are not bugs, so they skip the error reporter, but an operator still needs to see them.
		const warned =
			expected.infrastructure.length === 0
				? Effect.void
				: Effect.logWarning("RPC infrastructure failure", redactDiagnosticCause(Cause.fromReasons(expected.infrastructure)));
		return warned.pipe(Effect.andThen(Effect.failCause(expected.cause)));
	}
	const rejection = new InternalServerError({ message: redactText(wording.message ?? UNEXPECTED_WORDING, isSensitiveKey) });
	Object.defineProperties(rejection, {
		cause: { configurable: true, enumerable: false, value: cause },
		[ErrorReporter.ignore]: { configurable: true, enumerable: false, value: true },
	});
	return reportUnexpected(cause).pipe(
		Effect.andThen(Effect.failCause(Cause.fromReasons([...Cause.fail(rejection).reasons, ...cause.reasons.filter(Cause.isInterruptReason)]))),
	);
}
