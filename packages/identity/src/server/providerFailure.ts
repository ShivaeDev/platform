import { Cause, Effect, Predicate, Record, Schema } from "effect";
import { BoundaryWording, UNAVAILABLE_WORDING } from "@shivaedev/errors/BoundaryWording.ts";
import { redact } from "@shivaedev/errors/redact.ts";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";

// Better Auth names its own command, which would change the database past the app's migrations.
const ITS_COMMAND = "Run `npx auth migrate` to add the missing tables and columns.";
const OUR_COMMAND = "Write a migration with `node src/server/main.ts auth-migration > src/server/migrations/<number>_auth.ts` and run it.";

function withOurCommand(failure: unknown): unknown {
	if (!(Predicate.isReadonlyObject(failure) && failure.code === "SCHEMA_MISMATCH")) {
		return failure;
	}
	return Record.map(failure, (value) => (Predicate.isString(value) ? value.replace(ITS_COMMAND, OUR_COMMAND) : value));
}

export function providerFailure(cause: unknown) {
	if (Schema.is(AuthUnavailable)(cause)) {
		return Effect.fail(cause);
	}
	return Effect.andThen(
		Effect.logError("Authentication provider failed", withOurCommand(redact(Cause.isUnknownError(cause) ? cause.cause : cause))),
		Effect.flatMap(BoundaryWording, ({ unavailable = UNAVAILABLE_WORDING }) => Effect.fail(new AuthUnavailable({ message: unavailable }))),
	);
}
