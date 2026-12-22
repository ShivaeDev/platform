import { Config, Effect, Layer, Schema } from "effect";
import { allowedAccounts } from "@shivaedev/identity/server/better-auth/allowedAccounts.ts";

const Greeting = Schema.String.check(Schema.makeFilter((value) => value.endsWith("!") || "a greeting ends with !"));
const Season = Schema.String.check(Schema.makeFilter((value) => value === "summer"));

export const preflight = Layer.effectDiscard(
	Effect.asVoid(
		Config.all([
			allowedAccounts.pipe(Config.withDefault([])),
			Config.Int("DEVICE_TOKEN").pipe(Config.withDefault(0)),
			Config.schema(Greeting, "GREETING").pipe(Config.withDefault("Hello!")),
			Config.schema(Season, "SEASON").pipe(Config.withDefault("summer")),
		]),
	),
);
