import { Logger, LogLevel, Queue, References } from "effect";
import type { SeenError } from "@shivaedev/admin/server/appErrors.ts";
import { seenError } from "#seenError.ts";

export function errorRecorder(lines: Queue.Enqueue<SeenError>) {
	return Logger.make((options) => {
		if (LogLevel.isGreaterThanOrEqualTo(options.logLevel, "Error")) {
			Queue.offerUnsafe(lines, seenError({ ...options, annotations: options.fiber.getRef(References.CurrentLogAnnotations) }));
		}
	});
}
