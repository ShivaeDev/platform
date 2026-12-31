import * as PgClient from "@effect/sql-pg/PgClient";
import { Context, Effect, Layer, Redacted } from "effect";
import type { SqlError } from "effect/sql/SqlError";
import { type PostgresOptions, postgresLayer } from "@shivaedev/sql/postgresLayer.ts";
import { connectionHint } from "#server/connectionHint.ts";
import { databaseName } from "#server/databaseOwner.ts";

export const administer = Effect.fn("PostgresTest.administer")(function* <A>(
	url: Redacted.Redacted<string>,
	operation: (admin: PgClient.PgClient) => Effect.Effect<A, SqlError>,
	options?: PostgresOptions,
) {
	return yield* Effect.scoped(
		Effect.gen(function* () {
			const services = yield* Layer.build(postgresLayer(url, { ...options, transformQueryNames: undefined, transformResultNames: undefined }));
			return yield* operation(Context.get(services, PgClient.PgClient));
		}).pipe(Effect.mapError(connectionHint)),
	);
});

export const database = Effect.fn("PostgresTest.database")(function* (
	url: Redacted.Redacted<string>,
	release: (name: string) => Effect.Effect<unknown>,
	template = "template0",
	options?: PostgresOptions,
) {
	const name = yield* databaseName;
	const target = new URL(Redacted.value(url));
	target.pathname = `/${name}`;
	target.searchParams.delete("database");
	yield* Effect.acquireRelease(
		// Copying the files takes about half as long as PostgreSQL's default, which writes every page to its log, when several workers do it at once.
		administer(url, (admin) => admin`create database ${admin(name)} template ${admin(template)} strategy file_copy`, options),
		() => release(name),
	);
	return { name, url: Redacted.make(target.toString()) };
});
