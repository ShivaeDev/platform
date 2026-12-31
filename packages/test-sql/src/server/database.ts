import type * as PgClient from "@effect/sql-pg/PgClient";
import { Context, type Effect, type Redacted, type Scope } from "effect";
import type * as Reactivity from "effect/reactivity/Reactivity";
import type { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import type { StatementGate } from "#server/statementGate.ts";

export type PostgresTestServices = PgClient.PgClient | SqlClient.SqlClient | Reactivity.Reactivity;
export type PostgresTestTemplate = "empty" | "migrated";

export interface PostgresTestDatabaseService {
	readonly awaitCleanup: Effect.Effect<void>;
	readonly clone: (
		template: PostgresTestTemplate,
	) => Effect.Effect<Context.Context<PostgresTestServices | PostgresTestDatabase>, SqlError, Scope.Scope>;
	readonly isolated: Effect.Effect<Context.Context<PostgresTestServices | PostgresTestDatabase>, SqlError, Scope.Scope>;
	readonly statements: StatementGate;
	readonly url: Redacted.Redacted<string>;
}

export class PostgresTestDatabase extends Context.Service<PostgresTestDatabase, PostgresTestDatabaseService>()(
	"@shivaedev/test-sql/server/PostgresTestDatabase",
) {}
