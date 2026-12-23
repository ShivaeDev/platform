import { Context, Effect, Layer, Logger, Queue } from "effect";
import type { SeenError } from "@shivaedev/admin/server/appErrors.ts";
import type { AppDescription } from "#AppDescription.ts";
import { errorRecorder } from "#adapters/errorRecorder.ts";

const WAITING_LINES = 1000;

export class ErrorLines extends Context.Service<ErrorLines, Queue.Queue<SeenError>>()("@shivaedev/server/ErrorLines") {}

// A host provides it below its redaction, which wraps every logger it finds: this one then sees each line once, with its secrets masked.
export function errorLines({ auth }: AppDescription) {
	return auth?.roles === undefined
		? Layer.empty
		: Layer.effectContext(
				Effect.gen(function* () {
					const lines = yield* Queue.dropping<SeenError>(WAITING_LINES);
					return Context.make(ErrorLines, lines).pipe(
						Context.add(Logger.CurrentLoggers, new Set([...(yield* Logger.CurrentLoggers), errorRecorder(lines)])),
					);
				}),
			);
}
