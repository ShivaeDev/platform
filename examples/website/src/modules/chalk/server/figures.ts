import { DateTime, Effect, Metric } from "effect";
import { sqlStatements } from "@shivaedev/server/sqlStatements.ts";

// Two figures about the server that the page shows to visitors. Each query adds them to its answer after its last read.
// The page subtracts the time at which a row was saved from answeredAtMs: that is how long the server took, without the network.
// "sqlStatementCount" is how many SQL statements this server process has sent since it started, and the page shows how fast it grows.
export const serverFigures = Effect.gen(function* () {
	const { count } = yield* Metric.value(sqlStatements);
	return { answeredAtMs: DateTime.toEpochMillis(yield* DateTime.now), sqlStatementCount: count };
});
