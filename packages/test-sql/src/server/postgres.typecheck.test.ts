import * as PgClient from "@effect/sql-pg/PgClient";
import { Effect, Layer, Redacted, Scope } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { expectTypeOf } from "vitest";
import { makeEffectIt } from "@shivaedev/test-story/server/runner/adapters/makeEffectIt.ts";
import { makePostgresTestLayer } from "#server/postgres.ts";
import { withIsolatedDatabase } from "#server/withIsolatedDatabase.ts";
import { withTestTransaction } from "#server/withTestTransaction.ts";
import { Missing } from "#test/missing/service.ts";

const options = {
	migrations: { loader: Migrator.fromRecord({}) },
	url: Redacted.make("postgresql://typecheck"),
};
const layer = makePostgresTestLayer(options);
expectTypeOf<Layer.Services<typeof layer>>().toEqualTypeOf<never>();

const withFixtures = makePostgresTestLayer({ ...options, fixtures: Effect.service(Missing) });
expectTypeOf<Layer.Services<typeof withFixtures>>().toEqualTypeOf<Missing>();
const withFixturesOfUrl = makePostgresTestLayer({ ...options, fixtures: () => Effect.service(Missing) });
expectTypeOf<Layer.Services<typeof withFixturesOfUrl>>().toEqualTypeOf<Missing>();
const initialized = makePostgresTestLayer({ initialize: () => Effect.service(Missing), url: options.url });
expectTypeOf<Layer.Services<typeof initialized>>().toEqualTypeOf<Missing>();

// @ts-expect-error Choose an initializer or migrations, not both.
makePostgresTestLayer({ ...options, initialize: () => Effect.void });
// @ts-expect-error A preparation strategy is required.
makePostgresTestLayer({ url: options.url });

const { effectApp } = makeEffectIt({ around: withTestTransaction, layer });
effectApp("supplies the PostgreSQL services to a body", function* () {
	yield* SqlClient.SqlClient;
	yield* Scope.Scope;
	yield* withIsolatedDatabase(Effect.service(PgClient.PgClient));
});
// @ts-expect-error The PostgreSQL test Layer does not supply Missing.
effectApp("rejects an unmet body service", function* () {
	return yield* Missing;
});

makeEffectIt({ around: withIsolatedDatabase, layer });
// @ts-expect-error An isolated wrapper needs the database service.
makeEffectIt({ around: withIsolatedDatabase, layer: Layer.empty });
