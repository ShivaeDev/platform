import { Cause, Context, ErrorReporter, Predicate, type References } from "effect";
import { redact } from "#redact.ts";
import { isSensitiveKey, REDACTED, redactErrorStack, redactText, type SensitiveKey } from "#sensitive.ts";

function reporterHints(error: Error, sensitive: SensitiveKey) {
	return {
		...(ErrorReporter.isIgnored(error) ? { [ErrorReporter.ignore]: true } : {}),
		...(ErrorReporter.severity in error ? { [ErrorReporter.severity]: ErrorReporter.getSeverity(error) } : {}),
		...(ErrorReporter.attributes in error ? { [ErrorReporter.attributes]: redact(ErrorReporter.getAttributes(error), sensitive) } : {}),
	};
}
// An error types its name and message as strings but can hold anything: Effect's NoSuchElementError without a message sets its message to undefined.
function errorText(key: string, value: unknown, missing: string, sensitive: SensitiveKey): string {
	return sensitive(key) ? REDACTED : redactText(Predicate.isString(value) ? value : missing, sensitive);
}
function redactError(error: Error, sensitive: SensitiveKey): Error {
	const cause = sensitive("cause") ? REDACTED : redact(error.cause, sensitive);
	const options = error.cause === undefined ? undefined : { cause };
	const message = errorText("message", error.message, "", sensitive);
	const copy = Object.assign(
		new Error(message, options),
		redact(Object.fromEntries(Object.entries(error)), sensitive),
		reporterHints(error, sensitive),
	);
	Object.defineProperty(copy, "message", { configurable: true, value: message, writable: true });
	Object.defineProperty(copy, "name", { configurable: true, value: errorText("name", error.name, "Error", sensitive), writable: true });
	Object.defineProperty(copy, "stack", {
		configurable: true,
		value: redactErrorStack(error, sensitive),
		writable: true,
	});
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
			frames.push({ name: sensitive("name") ? REDACTED : redactText(current.name, sensitive), source: current });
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
					return sensitive("name") || sensitive("message") ? REDACTED : redactText(value, sensitive);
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
