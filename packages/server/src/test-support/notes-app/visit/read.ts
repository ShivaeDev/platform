import { Effect } from "effect";
import type { initialize } from "#test/notes-app/visit/initialize.ts";

export function read(visit: Effect.Success<typeof initialize>) {
	return Effect.fn("Visit.read")(() => Effect.succeed(visit));
}
