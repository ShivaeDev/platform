import { Effect, Logger } from "effect";
import { redactingLogger } from "@shivaedev/errors/adapters/redactingLogger.ts";

export function workerDiagnostics<A, E, R>(effect: Effect.Effect<A, E, R>) {
	return Effect.flatMap(Logger.CurrentLoggers, (loggers) =>
		Effect.provideService(effect, Logger.CurrentLoggers, new Set([...loggers].map((logger) => redactingLogger(logger)))),
	);
}
