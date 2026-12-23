import { pathToFileURL } from "node:url";
import { Effect } from "effect";
import { SetupFailure } from "#failure.ts";

function messageOf(cause: unknown): string {
	return cause instanceof Error ? cause.message : String(cause);
}

export function importedDefault(file: string): Effect.Effect<unknown, SetupFailure> {
	return Effect.tryPromise({
		catch: (cause) => new SetupFailure({ cause, message: `cannot load ${file}: ${messageOf(cause)}` }),
		try: async (): Promise<unknown> => (await import(pathToFileURL(file).href)).default,
	});
}
