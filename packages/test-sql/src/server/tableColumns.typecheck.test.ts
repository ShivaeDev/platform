import type { Effect, Schema } from "effect";
import type { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import { expectTypeOf } from "vitest";
import { type PostgresColumn, tableColumns } from "#server/tableColumns.ts";

const readout = tableColumns("items");
expectTypeOf<Effect.Success<typeof readout>>().toEqualTypeOf<readonly PostgresColumn[]>();
expectTypeOf<Effect.Error<typeof readout>>().toEqualTypeOf<SqlError | Schema.SchemaError>();
expectTypeOf<Effect.Services<typeof readout>>().toEqualTypeOf<SqlClient.SqlClient>();
