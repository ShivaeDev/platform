import { Context, Effect, ErrorReporter, Layer, Logger, References } from "effect";
import { redactingLogger } from "@shivaedev/errors/adapters/redactingLogger.ts";
import { redactingErrorReporter } from "@shivaedev/errors/redactCause.ts";
import { type HostRedactionPolicy, redactionForTrace } from "#RedactionPolicy.ts";
import { requestPathMask } from "#requestPathMask.ts";

function requestErrorReporter(reporter: ErrorReporter.ErrorReporter, policy: HostRedactionPolicy): ErrorReporter.ErrorReporter {
	return {
		[ErrorReporter.TypeId]: ErrorReporter.TypeId,
		report: (options) => {
			const sensitive = redactionForTrace(policy, options.fiber.getRef(References.CurrentLogAnnotations)["rpc.method"]);
			return redactingErrorReporter(reporter, requestPathMask(options.fiber.context, sensitive)).report(options);
		},
	};
}
export function redactingDiagnostics(policy: HostRedactionPolicy) {
	return Layer.effectContext(
		Effect.gen(function* () {
			const loggers = yield* Logger.CurrentLoggers;
			const reporters = yield* ErrorReporter.CurrentErrorReporters;
			const safeLoggers = new Set(
				[...loggers].map((logger) =>
					Logger.make((options) => {
						function sensitive(annotations: Readonly<Record<string, unknown>>) {
							return requestPathMask(options.fiber.context, redactionForTrace(policy, annotations["rpc.method"]));
						}
						return redactingLogger(logger, sensitive).log(options);
					}),
				),
			);
			return Context.make(Logger.CurrentLoggers, safeLoggers).pipe(
				Context.add(ErrorReporter.CurrentErrorReporters, new Set([...reporters].map((reporter) => requestErrorReporter(reporter, policy)))),
			);
		}),
	);
}
