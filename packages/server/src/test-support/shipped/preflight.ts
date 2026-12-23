import { Config, Effect, Layer, Schema } from "effect";
import { allowedAccounts } from "@shivaedev/identity/server/better-auth/allowedAccounts.ts";

const Pool = Schema.Struct({ "SIZE": Schema.Int, "URL": Schema.String });
const Season = Schema.String.check(Schema.makeFilter((value) => value === "summer" || `${value} is no season`));

export const preflight = Layer.effectDiscard(
	Effect.asVoid(
		Config.all([
			allowedAccounts.pipe(Config.withDefault([])),
			Config.schema(Pool, "POOL").pipe(Config.withDefault(undefined)),
			Config.schema(Season, "SEASON").pipe(Config.withDefault("summer")),
		]),
	),
);
