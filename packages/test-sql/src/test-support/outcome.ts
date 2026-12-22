import { Effect, Predicate } from "effect";
import { Migrator } from "effect/sql";
import { isSqlError } from "effect/sql/SqlError";
import { answered } from "@shivaedev/test-story/server/answers.ts";

function sqlState(error: unknown) {
	return Predicate.hasProperty(error, "code") && typeof error.code === "string" ? error.code : "unknown";
}

export function failureOf(error: unknown): string {
	if (isSqlError(error)) {
		const driver = error.reason.cause instanceof Error ? error.reason.cause.message : "no message";
		const detail = error.reason._tag === "ConnectionError" ? (error.reason.message ?? driver) : driver;
		return `SQLSTATE ${sqlState(error.reason.cause)}: ${detail}`;
	}
	if (error instanceof Migrator.MigrationError) {
		return `${error.kind}: ${error.message}`;
	}
	return error instanceof Error ? error.message : String(error);
}

export function attempt<A, E, R>(effect: Effect.Effect<A, E, R>) {
	return answered(Effect.as(effect, "succeeded"), failureOf);
}
