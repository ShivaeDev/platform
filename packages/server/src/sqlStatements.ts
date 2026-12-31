import { Metric } from "effect";

// How many statements this process has sent to PostgreSQL since it started: `yield* Metric.value(sqlStatements)`.
export const sqlStatements = Metric.counter("sql_statements", { description: "Statements sent to PostgreSQL", incremental: true });
