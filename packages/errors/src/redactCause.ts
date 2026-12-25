import { Cause, Context, ErrorReporter, Predicate, type References } from "effect";
import { redact } from "#redact.ts";
import { hidesStackHeader, redactErrorMessage, redactErrorName, redactErrorStack, redactStackFrames } from "#redactError.ts";
import { isSensitiveKey, REDACTED, redactText, type SensitiveKey } from "#sensitive.ts";

function reporterHints(error: Error, sensitive: SensitiveKey) {
	return {
		...(ErrorReporter.isIgnored(error) ? { [ErrorReporter.ignore]: true } : {}),
		...(ErrorReporter.severity in error ? { [ErrorReporter.severity]: ErrorReporter.getSeverity(error) } : {}),
		...(ErrorReporter.attributes in error ? { [ErrorReporter.attributes]: redact(ErrorReporter.getAttributes(error), sensitive) } : {}),
	};
}
const MAX_CAUSES = 8;
// A cause stays an error, because a second redaction masks the name and the stack of a plain object as data.
function redactErrorCause(cause: unknown, sensitive: SensitiveKey, depth: number): unknown {
	if (sensitive("cause")) {
		return REDACTED;
	}
	return Predicate.isError(cause) && depth < MAX_CAUSES ? redactError(cause, sensitive, depth + 1) : redact(cause, sensitive);
}
function redactError(error: Error, sensitive: SensitiveKey, depth = 0): Error {
	const { cause: _cause, message: _message, name: _name, stack: _stack, ...fields } = Object.fromEntries(Object.entries(error));
	const options = error.cause === undefined ? undefined : { cause: redactErrorCause(error.cause, sensitive, depth) };
	const copy = Object.assign(new Error(redactErrorMessage(error, sensitive), options), redact(fields, sensitive), reporterHints(error, sensitive));
	Object.defineProperty(copy, "name", { configurable: true, value: redactErrorName(error, sensitive), writable: true });
	Object.defineProperty(copy, "stack", { configurable: true, value: redactErrorStack(error, sensitive), writable: true });
	return copy;
}
export function redactDefect(defect: unknown, sensitive: SensitiveKey = isSensitiveKey): unknown {
	return Predicate.isError(defect) ? redactError(defect, sensitive) : redact(defect, sensitive);
}
export function redactCause<E>(cause: Cause.Cause<E>, sensitive: SensitiveKey = isSensitiveKey): Cause.Cause<E> {
	return Cause.fromReasons(
		cause.reasons.flatMap<Cause.Reason<E>>((reason) =>
			Cause.isDieReason(reason)
				? Cause.annotate(Cause.die(redactDefect(reason.defect, sensitive)), Cause.reasonAnnotations(reason)).reasons
				: [reason],
		),
	);
}
function diagnosticReason(reason: Cause.Reason<unknown>, sensitive: SensitiveKey): Cause.Cause<unknown> {
	switch (reason._tag) {
		case "Fail":
			return Cause.fail(redactDefect(reason.error, sensitive));
		case "Die":
			return Cause.die(redactDefect(reason.defect, sensitive));
		case "Interrupt":
			return Cause.interrupt(reason.fiberId);
	}
}

function diagnosticAnnotations(reason: Cause.Reason<unknown>, sensitive: SensitiveKey) {
	const nativeStacks: Context.Key<Cause.StackTrace | Cause.InterruptorStackTrace, References.StackFrame>[] = [
		Cause.StackTrace,
		Cause.InterruptorStackTrace,
	];
	const annotations = new Map(
		[...reason.annotations]
			.filter(([key]) => !nativeStacks.some((service) => service.key === key))
			.map(([key, value]) => [key, sensitive(key) ? REDACTED : redact(value, sensitive)]),
	);
	if (sensitive("stack")) {
		return annotations;
	}
	const context = Cause.reasonAnnotations(reason);
	for (const service of nativeStacks) {
		const frame = Context.getOrUndefined(context, service);
		if (frame === undefined || sensitive(service.key)) {
			continue;
		}
		const frames: Array<{ readonly source: References.StackFrame; readonly name: string }> = [];
		let current: References.StackFrame | undefined = frame;
		while (current !== undefined && frames.length < 8) {
			frames.push({ name: redactText(current.name, sensitive), source: current });
			current = current.parent;
		}
		const redactedFrame = frames.reduceRight<References.StackFrame | undefined>(
			(parent, { source, name }) => ({
				name,
				parent,
				stack: () => {
					const value = source.stack();
					if (value === undefined) {
						return undefined;
					}
					return hidesStackHeader(sensitive) ? redactStackFrames(value, "Error", sensitive) : redactText(value, sensitive);
				},
			}),
			undefined,
		);
		annotations.set(service.key, redactedFrame);
	}
	return annotations;
}
export function redactDiagnosticCause(cause: Cause.Cause<unknown>, sensitive: SensitiveKey = isSensitiveKey): Cause.Cause<unknown> {
	return Cause.fromReasons(
		cause.reasons.flatMap((reason) => {
			const redacted = diagnosticReason(reason, sensitive);
			const annotations = diagnosticAnnotations(reason, sensitive);
			return Cause.annotate(redacted, Context.makeUnsafe(annotations), { overwrite: true }).reasons;
		}),
	);
}
export function redactingErrorReporter(reporter: ErrorReporter.ErrorReporter, sensitive: SensitiveKey = isSensitiveKey): ErrorReporter.ErrorReporter {
	return {
		[ErrorReporter.TypeId]: ErrorReporter.TypeId,
		report: (options) => reporter.report({ ...options, cause: redactDiagnosticCause(options.cause, sensitive) }),
	};
}
