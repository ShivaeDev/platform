import { identity, Predicate } from "effect";
import type { SqlError } from "effect/sql/SqlError";
import { storedIdentifier } from "#storedIdentifier.ts";

// Without `fallback` every other error stays as it is, so that an app tells people to try again when the connection was lost.
export function mapSqlError<TConstraints extends Readonly<Record<string, (error: SqlError) => unknown>>, TFallback = SqlError>(options: {
	readonly constraints: TConstraints;
	readonly fallback?: (error: SqlError) => TFallback;
}): (error: SqlError) => ReturnType<TConstraints[keyof TConstraints]> | TFallback;
export function mapSqlError(options: {
	readonly constraints: Readonly<Record<string, (error: SqlError) => unknown>>;
	readonly fallback?: (error: SqlError) => unknown;
}) {
	const handlers = new Map(Object.entries(options.constraints).map(([name, handler]) => [storedIdentifier(name), handler]));
	return (error: SqlError) => {
		const constraint = constraintOf(error);
		return ((constraint === undefined ? undefined : handlers.get(constraint)) ?? options.fallback ?? identity)(error);
	};
}

// The driver's own error names the constraint. Effect reads it only for a value that is taken.
function constraintOf({ reason }: SqlError) {
	if (reason._tag === "UniqueViolation") {
		return reason.constraint;
	}
	const named = reason._tag === "ConstraintError" && Predicate.hasProperty(reason.cause, "constraint") ? reason.cause.constraint : undefined;
	return Predicate.isString(named) ? named : undefined;
}
