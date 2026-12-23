import * as PgClient from "@effect/sql-pg/PgClient";
import { Context, Effect, Layer, type Redacted } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient, type SqlError } from "effect/sql";
import { postgresStream } from "#adapters/postgresStream.ts";
import type { SqlNameTransforms } from "#clientOptions.ts";
import { databaseAddress } from "#databaseAddress.ts";

export interface PostgresOptions extends SqlNameTransforms {
	readonly applicationName?: string | undefined;
	readonly "connectionTTL"?: PgClient.PgPoolConfig["connectionTTL"];
	readonly idleTimeout?: PgClient.PgPoolConfig["idleTimeout"];
	readonly maxConnections?: number | undefined;
}

// A package that provides this layer writes its services into its own declarations, where this name stands in for the driver it does not depend on.
export type PostgresServices = PgClient.PgClient | Reactivity.Reactivity | SqlClient.SqlClient;

export function postgresLayer(url: Redacted.Redacted<string>, options?: PostgresOptions): Layer.Layer<PostgresServices, SqlError.SqlError> {
	return Layer.effectContext(
		Effect.gen(function* () {
			const address = databaseAddress(url);
			const stream = yield* postgresStream(address);
			const client = yield* PgClient.make({ ...options, ...address, stream, transformJson: false, url });
			return Context.make(PgClient.PgClient, client).pipe(Context.add(SqlClient.SqlClient, client));
		}),
	).pipe(Layer.provideMerge(Layer.fresh(Reactivity.layer)));
}
