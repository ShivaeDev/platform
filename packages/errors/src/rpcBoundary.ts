import { Cause, Effect, ErrorReporter, Predicate, References, Schema } from "effect";
import { BoundaryWording, UNAVAILABLE_WORDING, UNEXPECTED_WORDING } from "#BoundaryWording.ts";
import { isRetryable } from "#infrastructure.ts";
import { redactDiagnosticCause } from "#redactCause.ts";
import { isSensitiveKey, redactText } from "#sensitive.ts";
import { AuthUnavailable, InternalServerError, isAuthUnavailable, isServiceUnavailable, ServiceUnavailable } from "#taxonomy.ts";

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
function reportUnexpected(cause: Cause.Cause<unknown>): Effect.Effect<void> {
	const diagnostic = redactDiagnosticCause(cause);
	return ErrorReporter.report(
		Cause.fromReasons(
			diagnostic.reasons.map((reason) => {
				if (Cause.isInterruptReason(reason)) {
					return reason;
				}
				const reported = Cause.isFailReason(reason) ? Cause.makeFailReason(reportable(reason.error)) : Cause.makeDieReason(reportable(reason.defect));
				return reported.annotate(Cause.reasonAnnotations(reason));
			}),
		),
	);
}
// A live view asks through handlers that have a boundary of their own, so an outage can meet a second one after it was worded and logged.
const answered = new WeakSet<object>();
function isOutage(failure: unknown) {
	return (isServiceUnavailable(failure) || isAuthUnavailable(failure)) && !answered.has(failure);
}
function infrastructureAnswer(failure: unknown, unavailable: string) {
	if (!(isRetryable(failure) || isOutage(failure))) {
		return undefined;
	}
	const Answer = isAuthUnavailable(failure) ? AuthUnavailable : ServiceUnavailable;
	const answer = new Answer({ message: unavailable });
	Object.defineProperty(answer, "cause", { configurable: true, enumerable: false, value: failure });
	answered.add(answer);
	return answer;
}
function declaredCause<E>(cause: Cause.Cause<unknown>, declared: (value: unknown) => value is E, unavailable: string) {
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
		const rejection = declared(reason.error) && !isOutage(reason.error) ? undefined : infrastructureAnswer(reason.error, unavailable);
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
		Effect.catchCause(self, (cause) =>
			Effect.flatMap(Effect.all([BoundaryWording, References.CurrentLogAnnotations]), ([wording, { requestId }]) =>
				boundaryAnswer(cause, declared, wording, requestId),
			),
		);
}

function boundaryAnswer<E>(
	cause: Cause.Cause<unknown>,
	declared: (value: unknown) => value is E,
	wording: typeof BoundaryWording.Service,
	requestId: unknown,
): Effect.Effect<never, E | InternalServerError> {
	const expected = declaredCause(cause, declared, redactText(wording.unavailable ?? UNAVAILABLE_WORDING, isSensitiveKey));
	if (expected !== undefined) {
		// Retryable failures are not bugs, so they skip the error reporter, but an operator still needs to see them.
		// A native RPC server can run this boundary without the host's redacting logger, so the warning masks its own cause.
		const warned =
			expected.infrastructure.length === 0
				? Effect.void
				: Effect.logWarning("RPC infrastructure failure", redactDiagnosticCause(Cause.fromReasons(expected.infrastructure)));
		return warned.pipe(Effect.andThen(Effect.failCause(expected.cause)));
	}
	const rejection = new InternalServerError({
		message: redactText(wording.message ?? UNEXPECTED_WORDING, isSensitiveKey),
		...(Predicate.isString(requestId) ? { requestId } : {}),
	});
	Object.defineProperties(rejection, {
		cause: { configurable: true, enumerable: false, value: cause },
		[ErrorReporter.ignore]: { configurable: true, enumerable: false, value: true },
	});
	return reportUnexpected(cause).pipe(
		Effect.andThen(Effect.failCause(Cause.fromReasons([...Cause.fail(rejection).reasons, ...cause.reasons.filter(Cause.isInterruptReason)]))),
	);
}
