import * as PgClient from "@effect/sql-pg/PgClient";
import * as PgPool from "@effect/sql-pg/PgPool";
import { Context, Effect, Layer, type Redacted } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import { postgresStream } from "#adapters/postgresStream.ts";
import type { SqlNameTransforms } from "#clientOptions.ts";
import { databaseAddress } from "#databaseAddress.ts";
import { makePostgresClient } from "#makePostgresClient.ts";

export interface PostgresOptions extends SqlNameTransforms {
	readonly acquireTimeout?: PgPool.Config["acquireTimeout"];
	readonly applicationName?: string | undefined;
	readonly "connectionTTL"?: PgPool.Config["connectionTTL"];
	readonly connectRetrySchedule?: PgPool.Config["connectRetrySchedule"];
	readonly idleTimeout?: PgPool.Config["idleTimeout"];
	readonly maxConnections?: number | undefined;
	readonly minConnections?: PgPool.Config["minConnections"];
}

export function postgresLayer(url: Redacted.Redacted<string>, options?: PostgresOptions) {
	return Layer.effectContext(
		Effect.gen(function* () {
			const address = databaseAddress(url);
			const stream = yield* postgresStream(url, address);
			const config = { ...options, ...address, stream, url };
			const pool = yield* PgPool.make(config);
			const client = yield* makePostgresClient(config).pipe(Effect.provideService(PgPool.PgPool, pool));
			return Context.make(PgPool.PgPool, pool).pipe(Context.add(PgClient.PgClient, client), Context.add(SqlClient.SqlClient, client));
		}),
	).pipe(Layer.provideMerge(Layer.fresh(Reactivity.layer)));
}
