import { Context, Effect, ErrorReporter, Layer, Logger, References } from "effect";
import { redactingLogger } from "@shivaedev/errors/adapters/redactingLogger.ts";
import { redactingErrorReporter } from "@shivaedev/errors/redactCause.ts";
import { type HostRedactionPolicy, redactionForRpc } from "#RedactionPolicy.ts";

function requestErrorReporter(reporter: ErrorReporter.ErrorReporter, policy: HostRedactionPolicy): ErrorReporter.ErrorReporter {
	return {
		[ErrorReporter.TypeId]: ErrorReporter.TypeId,
		report: (options) => {
			const sensitive = redactionForRpc(policy, options.fiber.getRef(References.CurrentLogAnnotations)["rpc.method"]);
			return redactingErrorReporter(reporter, sensitive).report(options);
		},
	};
}
export function redactingDiagnostics(policy: HostRedactionPolicy) {
	return Layer.effectContext(
		Effect.gen(function* () {
			const loggers = yield* Logger.CurrentLoggers;
			const reporters = yield* ErrorReporter.CurrentErrorReporters;
			const safeLoggers = new Set(
				[...loggers].map((logger) => redactingLogger(logger, (annotations) => redactionForRpc(policy, annotations["rpc.method"]))),
			);
			return Context.make(Logger.CurrentLoggers, safeLoggers).pipe(
				Context.add(ErrorReporter.CurrentErrorReporters, new Set([...reporters].map((reporter) => requestErrorReporter(reporter, policy)))),
			);
		}),
	);
}
