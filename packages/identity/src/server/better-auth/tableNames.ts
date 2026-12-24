import { Effect } from "effect";
import { providerFailure } from "#server/providerFailure.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";

export const tableNames = Effect.flatMap(SessionPolicy, ({ authTables }) =>
	authTables === undefined ? providerFailure("The app's SessionPolicy names no auth tables") : Effect.succeed(authTables),
);
