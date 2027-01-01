import { Effect } from "effect";
import { ReadRecorder } from "@shivaedev/changes/readRecorder.ts";
import { checkPolicy, type QueryReadPolicy, signedIn } from "#readPolicy.ts";
import type { RunGenerator } from "#servedOperation.ts";
import { runOf } from "#staleWrite.ts";

// A query that says who may read it asks that of everybody who runs it, also of another operation. One that only asks for
// a person is checked by its handler alone, because a job that runs it has none.
export function checkedRun(
	name: string,
	readPolicy: QueryReadPolicy<unknown, unknown, unknown>,
	declaration: { readonly run?: RunGenerator | undefined },
) {
	const { run } = runOf(declaration);
	if (run === undefined || readPolicy === signedIn) {
		return runOf(declaration);
	}
	return {
		run: (payload: never) =>
			checkPolicy({ name, readPolicy }, payload).pipe(Effect.provideService(ReadRecorder, ReadRecorder.defaultValue()), Effect.andThen(run(payload))),
	};
}
