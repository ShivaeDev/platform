import { DateTime, Effect, Metric } from "effect";
import { sqlStatements } from "@shivaedev/server/sqlStatements.ts";

// Read last in a query. The rows say when the command came in, so the page can tell how long the server took, whatever the network does.
export const serverNow = Effect.gen(function* () {
	const { count } = yield* Metric.value(sqlStatements);
	return { answeredAt: DateTime.toEpochMillis(yield* DateTime.now), statements: count };
});
