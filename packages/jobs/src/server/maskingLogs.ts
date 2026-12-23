import { Effect, Logger } from "effect";
import { redactingLogger } from "@shivaedev/errors/adapters/redactingLogger.ts";

// Every line that jobs writes goes through here, because the annotations of the process that starts it can hold a secret too.
export function maskingLogs<A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> {
	return Effect.flatMap(Logger.CurrentLoggers, (loggers) =>
		Effect.provideService(effect, Logger.CurrentLoggers, new Set([...loggers].map((logger) => redactingLogger(logger)))),
	);
}
