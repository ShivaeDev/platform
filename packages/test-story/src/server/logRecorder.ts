import { type Cause, Context, Effect, Logger, type LogLevel, References, Tracer } from "effect";
import { noteLoggedError } from "#server/loggedErrors.ts";
import { recordedSignals } from "#server/recordedSignals.ts";
import { type UntilOptions, until } from "#server/until.ts";

export interface RecordedLog {
	readonly annotations: Readonly<Record<string, unknown>>;
	readonly cause: Cause.Cause<unknown>;
	readonly level: LogLevel.LogLevel;
	readonly logSpans: Readonly<Record<string, number>>;
	readonly message: unknown;
	readonly spanId: string | undefined;
	readonly traceId: string | undefined;
}

// Effect hands a logger every argument of a log call as one array, so a single argument reads back as itself.
function logged(message: unknown): unknown {
	return Array.isArray(message) && message.length === 1 ? message[0] : message;
}

// Recording stops when the acquiring scope closes, so a fiber that outlives its story cannot add lines to that story's readouts.
export const logRecorder = Effect.gen(function* () {
	const signals = yield* recordedSignals<RecordedLog>();
	let recording = true;
	const logger = Logger.make((options) => {
		if (recording) {
			const span = Context.getOrUndefined(options.fiber.context, Tracer.ParentSpan);
			const log: RecordedLog = {
				annotations: options.fiber.getRef(References.CurrentLogAnnotations),
				cause: options.cause,
				level: options.logLevel,
				logSpans: Object.fromEntries(options.fiber.getRef(References.CurrentLogSpans)),
				message: logged(options.message),
				spanId: span?.spanId,
				traceId: span?.traceId,
			};
			signals.push(log);
			noteLoggedError(log);
		}
	});
	yield* Effect.addFinalizer(() =>
		Effect.sync(() => {
			recording = false;
			signals.end();
		}),
	);
	return {
		layer: Logger.layer([logger]),
		logger,
		logs: signals.values,
		messages: () => Effect.sync(() => signals.values.map(({ message }) => message)),
		untilLogged: (matches: (log: RecordedLog) => boolean, options: UntilOptions) => until(signals.stream, matches, options),
	};
});

export type LogRecorder = Effect.Success<typeof logRecorder>;
