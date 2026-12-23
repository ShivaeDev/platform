import process from "node:process";
import { Effect, Schema } from "effect";

const Missing = Schema.is(Schema.Struct({ code: Schema.Literal("ENOENT") }));

// The settings of a developer's machine. Node keeps every variable that is really set, so the file never overrides a deployment's.
export const localSettings = Effect.try({ catch: (cause) => cause, try: () => process.loadEnvFile(".env.local") }).pipe(
	Effect.catchIf(Missing, () => Effect.void),
	Effect.orDie,
);
