import { Deferred, Effect } from "effect";
import { admittedMcp } from "#test/mcp.ts";

export function pendingAdmission(name: string) {
	return admittedMcp.trait("connections", `${name}'s next admission check waits for the list`, function* (engine) {
		engine.admission.nextCheckWaits = true;
		yield* Effect.addFinalizer(() => Deferred.succeed(engine.admission.resume, undefined));
	});
}
