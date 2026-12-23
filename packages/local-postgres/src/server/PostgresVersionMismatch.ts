import { Schema } from "effect";

export class PostgresVersionMismatch extends Schema.TaggedError<PostgresVersionMismatch>()("PostgresVersionMismatch", {
	expectedVersion: Schema.Literal("18"),
	observedVersion: Schema.String,
}) {
	override get message() {
		return "Expected local PostgreSQL 18. Check the existing service; setup never removes containers or data.";
	}
}
