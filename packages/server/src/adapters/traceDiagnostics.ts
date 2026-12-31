import { Clock, Context, Effect, ErrorReporter, Exit, Layer, Logger, Option, References, Tracer } from "effect";

// Railway's receiver accepts traces only, so diagnostics use the same span exporter. The tracer below masks what they put into a span.
export const traceDiagnostics = Layer.unwrap(
	Effect.gen(function* () {
		const tracer = yield* Tracer.Tracer;
		const clock = yield* Clock.Clock;
		function span(name: string, fiber: Logger.Options<unknown>["fiber"], timestamp: bigint) {
			return tracer.span({
				annotations: Context.empty(),
				kind: "internal",
				links: [],
				name,
				parent: Option.fromUndefinedOr(fiber.cache.span),
				root: false,
				sampled: true,
				startTime: timestamp,
			});
		}
		const logger = Logger.make((options) => {
			const timestamp = clock.currentTimeNanosUnsafe();
			const entry = span("effect.log", options.fiber, timestamp);
			entry.event("log", timestamp, {
				...options.fiber.getRef(References.CurrentLogAnnotations),
				"log.message": options.message,
				"log.severity": options.logLevel,
			});
			entry.end(timestamp, options.cause.reasons.length === 0 ? Exit.void : Exit.failCause(options.cause));
		});
		const reporter = ErrorReporter.make(({ attributes, cause, fiber, severity, timestamp }) => {
			const entry = span("effect.error", fiber, timestamp);
			const annotations = fiber.getRef(References.CurrentLogAnnotations);
			for (const [key, value] of Object.entries({ ...annotations, ...attributes, "error.severity": severity })) {
				entry.attribute(key, value);
			}
			entry.end(timestamp, Exit.failCause(cause));
		});
		return Layer.merge(Logger.layer([logger], { mergeWithExisting: true }), ErrorReporter.layer([reporter], { mergeWithExisting: true }));
	}),
);
