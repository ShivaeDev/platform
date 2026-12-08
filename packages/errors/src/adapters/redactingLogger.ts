import { Context, Logger, References } from "effect";
import { redact, redactRecord } from "#redact.ts";
import { redactDiagnosticCause } from "#redactCause.ts";
import { isSensitiveKey, type SensitiveKey } from "#sensitive.ts";

function defaultSensitive(): SensitiveKey {
	return isSensitiveKey;
}

// A logger reads annotations from its fiber, so the masked set replaces them only while the wrapped logger runs and the fiber keeps its own.
export function redactingLogger<TOutput>(
	logger: Logger.Logger<unknown, TOutput>,
	sensitiveFor: (annotations: Readonly<Record<string, unknown>>) => SensitiveKey = defaultSensitive,
): Logger.Logger<unknown, TOutput> {
	return Logger.make((options) => {
		const context = options.fiber.context;
		const raw = options.fiber.getRef(References.CurrentLogAnnotations);
		const sensitive = sensitiveFor(raw);
		options.fiber.setContext(Context.add(context, References.CurrentLogAnnotations, redactRecord(raw, sensitive)));
		try {
			return logger.log({ ...options, cause: redactDiagnosticCause(options.cause, sensitive), message: redact(options.message, sensitive) });
		} finally {
			options.fiber.setContext(context);
		}
	});
}
