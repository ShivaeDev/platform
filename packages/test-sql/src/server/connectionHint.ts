import { Predicate } from "effect";
import { ConnectionError, isSqlError, SqlError } from "effect/sql/SqlError";

const SETUP = "Prepare it with your app's setup command, which is `pnpm db:setup` in an app made by create-app.";

function hintFor(code: unknown, reported: string): string | undefined {
	switch (code) {
		case "3D000":
			return `The test database is missing: ${reported}. ${SETUP}`;
		case "53300":
			return "PostgreSQL connection limit reached (SQLSTATE 53300): check max_connections and role connection limits. Try vitest run --maxWorkers=4, reduce the suite's maxConnections, or increase the server's connection budget.";
		case "ECONNREFUSED":
			return `No PostgreSQL server answers for the tests: ${reported}. ${SETUP}`;
		default:
			return undefined;
	}
}

export function connectionHint<E>(error: E): E | SqlError {
	if (!(isSqlError(error) && Predicate.hasProperty(error.reason.cause, "code") && error.reason.cause instanceof Error)) {
		return error;
	}
	const { cause, operation } = error.reason;
	const message = hintFor(cause.code, cause.message);
	return message === undefined ? error : new SqlError({ reason: new ConnectionError({ cause, message, operation }) });
}
