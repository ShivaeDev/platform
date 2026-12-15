import { Config, Effect, Option, Redacted } from "effect";

export const SIGNING_KEY = "NATIVE_UPDATE_KEY";

// Only the build that goes to production has the key, so every other one goes on without it.
export const signingKey = Effect.map(
	Config.Redacted(SIGNING_KEY).pipe(Config.option),
	Option.filter((key) => Redacted.value(key) !== ""),
);
