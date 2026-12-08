import { type Cause, Context, Effect, Logger, type LogLevel, References, Tracer } from "effect";

export interface RecordedLog {
	readonly annotations: Readonly<Record<string, unknown>>;
	readonly cause: Cause.Cause<unknown>;
	readonly level: LogLevel.LogLevel;
	readonly message: unknown;
	readonly traceId: string | undefined;
}

// Effect hands a logger every argument of a log call as one array, so a single argument reads back as itself.
function logged(message: unknown): unknown {
	return Array.isArray(message) && message.length === 1 ? message[0] : message;
}

// Recording stops when the acquiring scope closes, so a fiber that outlives its story cannot add lines to that story's readouts.
export const logRecorder = Effect.gen(function* () {
	const logs: RecordedLog[] = [];
	let recording = true;
	const logger = Logger.make((options) => {
		if (recording) {
			logs.push({
				annotations: options.fiber.getRef(References.CurrentLogAnnotations),
				cause: options.cause,
				level: options.logLevel,
				message: logged(options.message),
				traceId: Context.getOrUndefined(options.fiber.context, Tracer.ParentSpan)?.traceId,
			});
		}
	});
	yield* Effect.addFinalizer(() =>
		Effect.sync(() => {
			recording = false;
		}),
	);
	return {
		layer: Logger.layer([logger]),
		logger,
		logs,
		messages: () => Effect.sync(() => logs.map(({ message }) => message)),
	};
});

export type LogRecorder = Effect.Success<typeof logRecorder>;
