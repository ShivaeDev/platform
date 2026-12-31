import { Cause, type Effect, Predicate, Schema } from "effect";
import { Migrator } from "effect/sql";
import { isSqlError } from "effect/sql/SqlError";
import { answered, words } from "@shivaedev/test-story/server/answers.ts";
import { OptimisticConcurrencyError } from "#repository.ts";

function sqlState(cause: unknown) {
	return Predicate.hasProperty(cause, "code") && typeof cause.code === "string" && /^[0-9A-Z]{5}$/u.test(cause.code)
		? ` (SQLSTATE ${cause.code})`
		: "";
}

export function failureOf(error: unknown): string {
	if (isSqlError(error)) {
		return `${words(error.reason._tag)}${sqlState(error.reason.cause)}`;
	}
	if (Schema.isSchemaError(error)) {
		const [, path] = /\n\s+at \["?(?<path>[^\n]+?)"?\]$/mu.exec(error.message) ?? [];
		return path === undefined ? `schema error: ${error.message}` : `schema error at ${path.replaceAll(/"?\]\["?/gu, ".")}`;
	}
	if (error instanceof Migrator.MigrationError) {
		const reason = error.cause === undefined ? "" : `, caused by ${failureOf(error.cause)}`;
		return `${words(error.kind)} migration: ${error.message}${reason}`;
	}
	if (error instanceof OptimisticConcurrencyError) {
		return `${error.reason} version conflict for ${JSON.stringify(error.id)} at version ${error.expectedVersion}`;
	}
	if (error instanceof Cause.NoSuchElementError) {
		return "no such row";
	}
	if (error instanceof Error && error.message !== "") {
		return error.message;
	}
	return Predicate.hasProperty(error, "_tag") && typeof error._tag === "string" ? words(error._tag) : String(error);
}

// What the caller gets: the answer itself, or the failure in words.
export function attempt<A, E, R>(effect: Effect.Effect<A, E, R>) {
	return answered(effect, failureOf);
}
