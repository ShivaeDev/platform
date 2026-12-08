# @shivaedev/sql

Describe a database row once with an Effect model and use it for writes, filters and decoded reads. Small repositories remove routine SQL work, while native transactions and migrations keep the database's ownership visible.

## Why you want this

A row type, an insert input, a filter type and a selected-result decoder can all disagree about the same field. This package takes them from the model, so a feature writes its query instead of maintaining another database interface:

```ts
const rows = yield* lines.findMany({
  where: { amount: 52, note: null },
  select: ["name", "amount"],
  orderBy: { field: "name", direction: "asc" },
  limit: 20,
});
```

`lines` is an invoice-line repository. Its model makes `amount` a number in application code even when the column stores text. This query filters with the number `52` and returns decoded records whose type contains only `name` and `amount`. The same model supplies writable inputs and database-generated IDs.

## Using it

### How to think about it

The application owns the database schema. For PostgreSQL, `postgresLayer` provides one native pool and the Effect SQL clients that use it. Configure new clients with `clientOptions` to map camelCase model fields to snake_case PostgreSQL columns. A **model** describes decoded row fields and the variants used for insertion, updating and JSON. A **repository** combines native `SqlModel` CRUD with a small `findMany` query whose filters and selected results use those fields.

Repository writes announce their table and returned row keys automatically. Every written row keeps its record key, including in bulk writes. Fields marked with `bucket` and tuple buckets declared on the collection also announce their old and new bucket keys. Each write uses `transact`; start a surrounding multi-write boundary with `transact` too, so keys leave only after its owning database commits. Bare native transactions are refused because their commit cannot be observed. The change ownership comes from `changes`; this package supplies the SQL boundary and the Reactivity publisher.

Migrations are ordinary Effects loaded by native Migrator. `migratePostgres` adds coordination for PostgreSQL runners sharing a ledger. It does not derive a table from a model: migration SQL and row codecs must agree.

The work has three parts: describe the model and provide its database once, choose repository operations per feature, and put each changed write inside the transaction that owns its commit.

### PostgreSQL server settings

Applications declare server settings through `postgresSettings` on server's [`appDatabase`](https://github.com/ShivaeDev/platform/tree/main/packages/server#postgresql-server-settings) and database-backed hosts. SQL owns the `PostgresSettings` type and `applyPostgresSettings` in `@shivaedev/sql/postgresSettings.ts`; the host runs the applier during database startup, before migrations, outside their transaction. Settings describe the cluster's current configuration, rather than numbered migration history. The declaration maps PostgreSQL setting names to string values, including PostgreSQL units; it has no preset or implicit settings.

The applier requires a nonempty `RAILWAY_REPLICA_ID`, which [Railway supplies to deployed replicas](https://docs.railway.com/reference/variables), and a native `PgClient` in the Effect environment so it can inspect the database destination. Destination port 55432 is always excluded, including when the URL selects its address through query parameters. This protects shared development PostgreSQL even when a local shell has every Railway variable. `railway run` service variables alone do not include the deployment replica ID, so `railway run`, stories, test-sql, `pnpm dev` and scripts do not apply settings. The app’s declaration stays the same in every environment.

On an eligible Railway connection, the applier reads `pg_settings`, compares live values with the declaration, writes only differences with `ALTER SYSTEM SET`, and then calls `pg_reload_conf()`, so a setting that needs no restart takes its new live value. Numeric, memory, time and boolean values compare by meaning: a declared `1s` equals a live `1000 ms`, `128MB` equals `16384 8kB`, and `true` equals `on`. A restart-only change logs its setting name and wanted value as pending; the live value remains until PostgreSQL restarts. These settings affect every database in the cluster, so apps sharing a cluster must agree on them.

`ALTER SYSTEM` requires a superuser for these server settings. On a non-superuser deployment, or when PostgreSQL refuses a value, startup warns with the setting name, live value and wanted value, then continues starting the app. Manage those settings through the database operator when the app cannot change them.

### One PostgreSQL pool per application

`postgresLayer(url, options)` from `@shivaedev/sql/postgresLayer.ts` provides the native `PgPool` service from `@effect/sql-pg/PgPool`, `PgClient`, `SqlClient` and a database-local Reactivity service together. `options` accepts `applicationName`, `maxConnections`, `minConnections`, `connectionTTL`, `idleTimeout`, `connectRetrySchedule`, `acquireTimeout`, `transformQueryNames`, `transformResultNames` and `transformJson`. The default `maxConnections` is 10, matching native `PgPool`. Database hosts expose this through `config.maxConnections`. Queries, transactions and raw connections reserved with `yield* pool.reserve` share the same `maxConnections` budget. A reservation holds its connection until its scope closes; release it before waiting for work that needs that slot.

```ts
import * as PgPool from "@effect/sql-pg/PgPool";
import { Effect, Redacted } from "effect";
import { postgresLayer } from "@shivaedev/sql/postgresLayer.ts";

const database = postgresLayer(Redacted.make("postgresql://localhost/example"), { maxConnections: 4 });
const backend = Effect.gen(function* () {
	const pool = yield* PgPool.PgPool;
	const connection = yield* pool.reserve;
	return yield* connection.query("select pg_backend_pid() as pid");
}).pipe(Effect.scoped, Effect.provide(database));
```

A database that is still starting refuses connections. Pass native `PgPool`'s `connectRetrySchedule`, for example `Schedule.spaced("1 second")`, and a checkout that cannot open a connection waits for the schedule's next attempt instead of failing, so a query started before PostgreSQL accepts connections runs once it does. The schedule applies to every checkout for the life of the pool, not only at startup, and native `PgPool` keeps retrying for as long as the schedule allows; bound it with `Schedule.upTo` or set `acquireTimeout`, which bounds the whole acquisition, retries included. Authentication failures are not retried.

`sql.batch([...])` on this client runs its statements on one connection in one round trip and returns each statement's rows as a typed tuple. Outside `withTransaction` the batch is one PostgreSQL transaction: a failing statement keeps none of the statements before it, and a setting made with `set_config(..., true)` is visible to the statements after it. Inside `withTransaction` the batch runs on the transaction's connection.

The Layer owns the pool and waits for every socket to close during shutdown. A reserved connection sees committed writes from client transactions in the same database; it does not implicitly join a client's open transaction. `appDatabase` from `@shivaedev/server/appDatabase.ts` and database-backed `appHost` from `@shivaedev/server/appDatabase.ts` compose this Layer and expose the pool to application services.

### SQL names: configure the client once

```ts
import * as PgClient from "@effect/sql-pg/PgClient";
import { Redacted } from "effect";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";

const database = PgClient.layer(
	clientOptions({
		url: Redacted.make("postgresql://localhost/example"),
	}),
);
```

`clientOptions` enables Effect SQL's `transformQueryNames` with Effect's `String.camelToSnake` and `transformResultNames` with `String.snakeToCamel` by default. A model field `createdAt` writes the migration-created `created_at` column, and returned rows contain `createdAt`. Inserts, selects, filters, ordering, updates and raw SQL share the client's transforms; column aliases are unnecessary. Write literal migration SQL with snake_case columns. In tagged SQL, interpolated identifiers such as `sql("createdAt")` are transformed; literal SQL text stays as written. The transforms rename columns only: `clientOptions` sets native `transformJson: false`, so the keys inside a `json` or `jsonb` value and a `sql.json(...)` fragment are stored and read back as written, such as `{ "item:cooked_fish": 1 }`. Pass `transformJson: true` to rename those keys as well, as native `PgClient` does by default.

To opt out for an existing database with quoted camelCase columns or models with snake_case fields, use `PgClient.layer(clientOptions(options, { snakeCase: false }))`. Existing native clients are unchanged until configured with this helper. Native `transformQueryNames` and `transformResultNames` supplied in `options` take precedence. For `appHost` from `@shivaedev/server/appDatabase.ts` or `appDatabase` from `@shivaedev/server/appDatabase.ts`, use `clientOptions` on their `config` object; the host forwards those native transforms to its client.

### Grouped values in flat columns

Use `Model.Group` from `@shivaedev/sql/Model.ts` inside a native Effect model when several columns form one value:

```ts
import { Schema } from "effect";
import { Model as NativeModel } from "effect/schema";
import { Model } from "@shivaedev/sql/Model.ts";

class Food extends NativeModel.Class<Food>("Food")({
	id: NativeModel.Field({ select: Schema.Number, update: Schema.Number }),
	name: Schema.String,
	energy: Model.Group({ low: Schema.NumberFromString, expected: Schema.NumberFromString, high: Schema.NumberFromString }, { prefix: "energy_" }),
}) {}
```

Repository inputs and returned values contain `energy: { low, expected, high }`. Storage uses `energy_low`, `energy_expected` and `energy_high`; the prefix is concatenated with each member name. Member codecs still encode and decode each value. The application creates those columns. `findById` and `findMany`, including `select: ["energy"]`, return the struct. A chosen-column update with `columns: ["energy"]` replaces the group together and preserves other columns. Use scalar model fields for filters, ordering and conflict targets; a group declares a stored value, not a relation or a nested query language.

### 1. Once per model: fields and writable variants

```ts
import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { makeRepository } from "@shivaedev/sql/repository.ts";

class InvoiceLine extends Model.Class<InvoiceLine>("InvoiceLine")({
	amount: Schema.NumberFromString,
	id: Model.Field({
		select: Schema.Number,
		update: Schema.Number,
		json: Schema.Number,
	}),
	name: Schema.String,
	note: Schema.NullOr(Schema.String),
}) {}

const makeInvoiceLines = makeRepository(InvoiceLine, { tableName: "invoice_line" });
```

The repository works on the table `tableName` names, keys rows by the model's `id` field and names its operation spans after the table, such as `invoice_line.findById`. Pass `idColumn` for a different or composite primary key; a model without an `id` field must name its `idColumn`, or the call does not compile. Pass `spanPrefix` to name the spans differently. A model with `bucket` fields names its table through its [collection](#transactions-and-invalidation) instead of `tableName`.

The database supplies `id` on insert. Its `Model.Field` includes the ID in selected rows, updates and JSON, and leaves it out of insertion. Keep the repository's ID field in the update variant. An ordinary field such as `name` participates in the writable variants. By default, `update` takes the complete update shape; select particular columns when changing only part of a row.

`amount` uses a text column in this example. `Schema.NumberFromString` encodes a number for storage and decodes the driver's string on reads. The SQL schema still owns column types, constraints and defaults.

A generated creation time can have a different database and JSON representation:

```ts
const createdAt = Model.Field({
	select: Schema.Date,
	json: Schema.DateFromString,
});
```

This field is absent from insert and update. A PostgreSQL `timestamptz` default supplies a `Date` on the database boundary, while the JSON codec encodes a string. Choose each field's schema for the values its driver or transport actually returns.

For PostgreSQL `int8` and one-dimensional `int4[]` columns, wrap the field's value schema with a storage codec:

```ts
import { int8 } from "@shivaedev/sql/int8.ts";
import { int4Array } from "@shivaedev/sql/int4Array.ts";

const Integers = Schema.Array(Schema.Int);
const StoredIntegers = int4Array(Integers);

class Sample extends Model.Class<Sample>("Sample")({
	id: int8(Schema.BigInt),
	values: Model.Field({ insert: StoredIntegers, select: StoredIntegers, update: StoredIntegers, json: Integers }),
}) {}
```

`int8(field)` keeps bigint values exact beyond `Number.MAX_SAFE_INTEGER` and encodes native `PgTypes.int8` parameters. The native driver returns `bigint`; no conversion through a JS number occurs. `int4Array(field)` encodes a native array parameter with the `int4` element OID, including for an empty array. Both take the field schema, preserve its validation, and unwrap their native parameters when repository writes decode returned rows. PostgreSQL still enforces its integer ranges.

Use the array storage codec on select, insert and update so equality filters encode empty arrays too. Keep an ordinary array schema for JSON. A bigint field transported as JSON likewise needs an explicit transport codec in its JSON variant; these helpers describe database storage.

For a PostgreSQL `jsonb` column, wrap the value schema with `jsonb`:

```ts
import { jsonb } from "@shivaedev/sql/jsonb.ts";

const Details = Schema.Struct({
	amount: Schema.NumberFromString,
	routes: Schema.Array(Schema.Struct({ routeKey: Schema.String })),
});

class Receipt extends Model.Class<Receipt>("Receipt")({
	id: Schema.Int,
	details: Model.Field({
		select: jsonb(Details),
		insert: jsonb(Details),
		update: jsonb(Details),
		json: Details,
	}),
}) {}
```

`jsonb` uses native `PgTypes.jsonb` parameters. The supplied schema encodes nested values for storage and decodes PostgreSQL's returned object through the repository, including projections. Here `amount` is a number in application code and a string inside the stored JSON. Invalid input or stored data fails with `SchemaError`. Use `jsonb(Schema.NullOr(Details))` for a nullable column: a null input binds SQL `NULL`. The application still owns the column's DDL.

For a PostgreSQL `json` column, wrap the value schema with `json` from `@shivaedev/sql/json.ts` in the same way. It uses native `PgTypes.json` parameters and treats the value schema, invalid data and null as `jsonb` does. PostgreSQL keeps a `json` value as the text it received, so an object's keys read back in the order they were written, where `jsonb` returns them reordered. Use it when another system reads the keys in order, such as a stored transcript that is replayed later.

`json` keeps key order, not bytes. The value still passes through `JSON.stringify` on the way in and `JSON.parse` on the way out: JavaScript puts integer-like keys such as `"1"` before the others, and the whitespace and number spelling of a value another client stored, such as `1.0`, are gone once the repository writes it back. A `Schema.Struct` value schema writes its keys in the schema's order, whatever order the input had; a schema that keeps the input's own keys, such as `Schema.Record(Schema.String, Schema.Unknown)`, keeps their order. PostgreSQL has no equality operator for `json`, so an equality filter on such a field fails with `SqlError`. For exact bytes, store the serialized text in a `text` column with `Schema.String`.

#### Fields that never leave the server

A hashed password or a provider refresh token belongs in the row and nowhere a client can read it. Declare it with `serverOnly` from `@shivaedev/sql/serverOnly.ts`:

```ts
import { Schema } from "effect";
import { Model } from "effect/schema";
import { serverOnly } from "@shivaedev/sql/serverOnly.ts";

class Credential extends Model.Class<Credential>("Credential")({
	digest: serverOnly(Schema.String),
	id: Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number }),
	owner: Schema.String,
}) {}
```

`serverOnly(schema)` returns this native field, with no JSON variants:

```ts
Model.Field({
	insert: Schema.RedactedFromValue(schema),
	select: Schema.RedactedFromValue(schema, { disallowEncode: true }),
	update: Schema.RedactedFromValue(schema),
});
```

The column holds the plain value, and the repository hands the handler a `Redacted<T>` that prints `<redacted>` in logs and defects; open it with `Redacted.value` where the server needs it. Under `appHost`, the field's name is also masked in every diagnostic, so a log that holds the opened value under that name still prints `<redacted>`. Inserts, updates, projections, `latestPerGroup`, upserts and `insertOrIgnore` on a unique constraint over the field, and equality, `in` and `deleteBatched` filters by a `Redacted` value all work against PostgreSQL. The filter types take no range bound (`gt`, `gte`, `lt`, `lte`) or `like` pattern on the field, whether `Redacted` or plain, and no plain value for its equality or `in` filters. Building a repository dies with `ServerOnlyKeyError` when the field is the ID column, a bucket or a tuple bucket column, because those values are announced as change keys.

The select variant refuses every encode. A contract that names the class as a success, or any other path that sends the stored row through Effect RPC, fails to encode it: the client receives a defect that names the field's path, such as `at ["value"]["digest"]`, and no part of the value. The generator in [`@shivaedev/build`](https://github.com/ShivaeDev/platform/tree/main/packages/build) refuses an operation whose `run` returns a `Redacted`, so a module's operations return a public shape of the row. A handler that returns the row typed as a public struct sends only the struct's fields.

This mark differs from a `sensitive: true` annotation, which [`@shivaedev/errors`](https://github.com/ShivaeDev/platform/tree/main/packages/errors#masking-secrets-in-failures) uses to mask a field in diagnostics while its value still reaches the client that owns it. Use `sensitive: true` for a value the client may see but logs may not, and `serverOnly` for a value only the server may hold.

Only `serverOnly` and `encrypted` refuse the wire. `Model.Sensitive(Schema.RedactedFromValue(schema))` and `Model.Sensitive(schema)` leave the field out of the JSON variants, but the class itself encodes the plain value, so a contract that sends the class sends it; do not use them for a field that must stay on the server.

#### Fields encrypted at rest

A provider's access or refresh token that a person entrusted to the application should not be readable by whoever can read the table. Declare it with `encrypted` from `@shivaedev/sql/encrypted.ts`, on a PostgreSQL `bytea` column:

```ts
import { Schema } from "effect";
import { Model } from "effect/schema";
import { encrypted } from "@shivaedev/sql/encrypted.ts";

class Connection extends Model.Class<Connection>("Connection")({
	accessToken: encrypted(Schema.String),
	id: Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number }),
	ownerId: Schema.String,
	refreshToken: encrypted(Schema.String),
}) {}
```

```sql
create table connections (id serial primary key, owner_id text not null, access_token bytea not null, refresh_token bytea not null);
```

The field behaves like `serverOnly`: inserts and updates take a `Redacted` value, reads return a `Redacted` that prints `<redacted>`, every encode of the select variant fails, so no response carries it, and it has no JSON variant. Before a write reaches the database the repository seals the JSON text of the value's encoded form with XChaCha20-Poly1305 from Effect's `Aead`, under a fresh 24-byte nonce from `SecureRandom`. The column holds one version byte, the nonce, and the sealed bytes with their 16-byte tag. Reading a value sealed under another key, or bytes that were changed, fails with `SchemaError` at the field, whose message names neither the value nor the key.

It protects the value against anyone who can read the database but not the application's configuration: a database dump, a backup, a SQL role that can read the table, or statement logs. It does not protect against a compromised application process, which holds the key and opens every value, or a leaked key. Because every write uses a fresh nonce, equal values never store equal bytes, so the field cannot be filtered, and building a repository dies with `EncryptedKeyError` when it is the ID column, a bucket, a tuple bucket column or a conflict column. The filter types leave the field out, and an owner field cannot be encrypted.

The repository's operations require `ColumnKey` from `@shivaedev/sql/ColumnKey.ts` with `Aead` and `SecureRandom` wherever the field is written, and `ColumnKey` with `Aead` wherever it is read. `appHost` from `@shivaedev/server/appHost.ts` or `@shivaedev/server/appDatabase.ts` and `workerHost` from `@shivaedev/server/workerHost.ts` provide all three. `ColumnKey.fromConfig` reads `COLUMN_ENCRYPTION_KEY`, 32 bytes in base64, with `Config.Redacted` once, when it is first needed. `makeRepository` loads the key while it builds the repository of a model with an encrypted field, so such a repository's build also requires `ColumnKey` and dies with `ColumnKeyError` when the key is missing or malformed, whose message names `COLUMN_ENCRYPTION_KEY` and never its text. A missing or malformed key is a deployment bug that no caller can act on, so no repository build, read or write carries `ColumnKeyError` in its error channel, and an operation that builds such a repository as it runs declares nothing for it. A host builds its repositories as it starts, so a host whose models declare an encrypted field dies at startup when the key is missing or malformed, and an application without encrypted fields never reads the key and configures nothing. Generate a key with `openssl rand -base64 32`, keep it with the application's other secrets and never in the database. The version byte leaves room for another key or format later; today one key opens every value, so replacing it makes the stored values unreadable.

An existing plain `text` column does not become encrypted by changing its model: the application's own migration changes the column to `bytea` and writes each value again through the repository, or the application asks people to connect again. Effect marks `Aead` and `SecureRandom` as unstable, so their API may change in an Effect release that this package then follows.

#### The field that names a row's owner

To export a person's data or erase their account, an application has to know which rows belong to them. Mark the one field that holds the owning person's user id with `owner` from `@shivaedev/sql/owner.ts`; [identity exports and erases](https://github.com/ShivaeDev/platform/tree/main/packages/identity#export-and-erase-a-persons-data) a person's owned rows from these marks, so a new table is covered once its model marks its owner:

```ts
import { Schema } from "effect";
import { Model } from "effect/schema";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { owner } from "@shivaedev/sql/owner.ts";

class Note extends Model.Class<Note>("Note")({
	id: Model.Generated(Schema.Number),
	title: Schema.String,
	userId: owner(bucket(Schema.NullOr(Schema.String))),
}) {}
```

`owner(schema)` is a schema annotation like `bucket`, so a field can carry both marks and keeps both meanings. The field decodes to the user id string and may be nullable. Building a repository dies with `OwnerFieldError`, naming the table and the fields, when a model marks two owner fields or marks a `serverOnly` or `encrypted` field as owner.

Every repository built with `makeRepository` or `makeOrderedChildren` reports its model to `RepositoryModels` from `@shivaedev/sql/RepositoryModels.ts` as it is built: the table and the model, and for an owned model the owner field and its column, both named as the client's SQL name transform stores them. Under the `collectRepositoryModels` Layer from the same module, `(yield* RepositoryModels).owned` reads back each owned model the repositories built on it reported, once per model and table: a repository built twice appears once, two models over one table both appear, and one model over two tables appears for each table. `appHost` builds on that Layer, so an operation it serves reads the host's owned models; a story or script provides the Layer itself, and without it `owned` is empty. A table the application reaches only through raw SQL is covered once it has a repository on a model with an owner mark.

### Share a table's repository and domain reads between services

Use `defineRepository` from `@shivaedev/sql/defineRepository.ts` to give the table's repository and its domain operations one native Effect service and Layer. Its initializer returns the whole public shape: values, repositories and functions are all allowed. Services declare that repository tag in `requires`, then read it from the environment. Keep repository construction out of each service's initializer.

For a pot with `id`, `amount` and `pending` integer fields, its repository module can own loading and replaying pending portions:

```ts
import { Effect } from "effect";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { Pot } from "#pots/Pot.ts";

const initializePots = Effect.gen(function* () {
	const rows = yield* makeRepository(Pot, { tableName: "pots" });
	const load = Effect.fn("Pots.load")((id: number) => rows.findById(id));
	const settle = Effect.fn("Pots.settle")(function* (id: number) {
		const pot = yield* load(id);
		return yield* rows.update({ ...pot, amount: pot.amount + pot.pending, pending: 0 });
	});
	return { rows, load, settle };
});

export const Pots = defineRepository({ id: "app/Pots", initialize: initializePots });
```

`Pots.layer` requires the initializer's services, including `SqlClient`. Its initialization errors stay in the Layer's error type, and resources acquired by initialization belong to the Layer's scope. The returned operations keep their own types and caller requirements; `defineRepository` does not bind their dependencies. Here `load` and `settle` close over `rows`, which captures the native SQL client.

Put service operations in their operation modules, reading the shared tag:

```ts
import { Effect } from "effect";
import { Pots } from "#pots/Pots.ts";

export const loadPot = Effect.fn("Plates.loadPot")(function* (id: number) {
	return yield* (yield* Pots).load(id);
});

export const settlePot = Effect.fn("PotLifecycle.settlePot")(function* (id: number) {
	return yield* (yield* Pots).settle(id);
});
```

Keep each operation in its own module. The two service assemblies import those operations:

```ts
import { Effect, Layer } from "effect";
import { defineService } from "@shivaedev/service/defineService.ts";
import { loadPot } from "#pots/loadPot.ts";
import { Pots } from "#pots/Pots.ts";
import { settlePot } from "#pots/settlePot.ts";

const Plates = defineService({
	id: "app/Plates",
	requires: [Pots],
	initialize: Effect.void,
	methods: () => ({ loadPot }),
});
const PotLifecycle = defineService({
	id: "app/PotLifecycle",
	requires: [Pots],
	initialize: Effect.void,
	methods: () => ({ settlePot }),
});

const features = Layer.merge(Plates.layer, PotLifecycle.layer).pipe(Layer.provide(Pots.layer));
```

Provide the application's PostgreSQL Layer to `features` once. Both services receive the same repository instance within that Layer build. Reuse the same `Pots.layer` value so native Layer memoization shares construction; `Layer.fresh` and separate builds intentionally create separate lifetimes. The repository does not open another pool or a transaction. Wrap work spanning both services in `transact`; repository reads and writes keep the caller's transaction and savepoints, and a failure rolls back the work across both services. The application chooses concurrency and locking for a read followed by an update. Closing the Layer scope releases its repository initialization resources.

```ts
import { transact } from "@shivaedev/sql/transact.ts";

const application = features.pipe(Layer.provideMerge(database));
const settleAndLoad = Effect.gen(function* () {
	const lifecycle = yield* PotLifecycle;
	const plates = yield* Plates;
	yield* lifecycle.settlePot(1);
	return yield* plates.loadPot(1);
}).pipe(transact(), Effect.provide(application));
```

`database` is the application's `postgresLayer`. `Layer.provideMerge` also keeps its SQL and Reactivity services available to the outer `transact`.

### 2. Per feature: write and query through the model

```ts
const reviseInvoiceLine = Effect.gen(function* () {
	const lines = yield* makeInvoiceLines;
	const inserted = yield* lines.insert({
		amount: 52,
		name: "Consulting",
		note: null,
	});
	const updated = yield* lines.update({
		...inserted,
		amount: 55,
		name: "Onsite consulting",
	});
	const found = yield* lines.findById(updated.id);
	yield* lines.delete(found.id);
	return yield* lines.findMany({ where: { id: found.id } });
});
```

`insert` returns an `InvoiceLine` with the generated ID and decoded amount. The update supplies the model's required fields, the by-ID read reaches the saved row, and the final query returns an empty list after deletion. Repository CRUD uses native model variants and SQL schemas; `findMany` adds model-derived queries.

When an unversioned row may be absent, opt into a typed missing-row failure:

```ts
yield* lines.update(input, { onMissing: "fail" });
```

This returns the decoded model or fails with `NoSuchElementError` in the error channel, just like `findById`. It supports single-column and composite keys and executes one `UPDATE … RETURNING` statement without checking existence first. A successful update announces changes after commit; a missing row announces nothing. Without the option, a missing row remains a defect. Versioned repositories use their existing `OptimisticConcurrencyError` contract instead.

To change chosen columns without reading the row first, pass their names beside an input containing the primary key and those values:

```ts
yield* lines.update({ id: 1, amount: 55 }, { columns: ["amount"] });
yield* lines.updateVoid({ id: 1, note: null }, { columns: ["note"] });
yield* lines.update({ id: 2, name: "Travel" }, { columns: ["name"], onMissing: "fail" });
```

Each call executes one `UPDATE … RETURNING` without a preliminary read, encodes only the selected fields and every primary-key component through the model's update schemas, and publishes its table, record and old/new bucket keys after commit. Other columns retain their stored values, including omitted update timestamps. The column list is nonempty and contains writable fields other than the primary key; invalid selections fail with `SchemaError`. Composite-key inputs include every key component. `updateVoid` discards the returned row; `update` returns the decoded model and keeps the same missing-row behavior as a complete update. Versioned repositories also accept column selection when the input includes the expected version.

A selected row can be passed unchanged to `update` or `updateVoid`, including a model with native `Model.DateTimeUpdateFromDate`. Repository update inputs accept its ordinary read-back date-time value without requiring `Model.Override`; a supplied value is preserved.

Inserts and complete updates may also leave out the fields that the model variant generates. The repository runs the variant's native constructor before encoding, so `Model.DateTimeInsertFromDate` and `Model.DateTimeUpdateFromDate` take `DateTime.now` from the fiber's `Clock` on `insert`, `insertVoid` and `insertMany`, and `Model.DateTimeUpdateFromDate` does the same on `update`. `upsert` fills both from the insert variant, so an upsert that inserts stores them at the clock's time. An upsert that hits the conflict writes only its `updateColumns`: it sets `updatedAt` from the clock when `updateColumns` lists `updatedAt`, keeps the stored `updatedAt` when it does not, and always keeps the stored `createdAt`, which `updateColumns` cannot name. A `TestClock` therefore pins the stored values. A value the caller passes is kept. Column-limited updates write only the columns they name and leave `updatedAt` as stored; use a complete `update` to set it from the clock.

For lists, choose the fields the caller needs:

```ts
const listInvoiceLines = (name: string | undefined) =>
	Effect.gen(function* () {
		const lines = yield* makeInvoiceLines;
		return yield* lines.findMany({
			where: { amount: 52, name, note: null },
			select: ["name", "amount"],
			orderBy: { field: "name", direction: "desc" },
			limit: 20,
		});
	});
```

For a filtered single-row read, use `findOne`:

```ts
const found = yield* lines.findOne({
	where: { amount: 52, note: null },
	select: ["name", "amount"],
	orderBy: { field: "name", direction: "asc" },
});
```

It returns `Option.some` of the selected decoded fields, or `Option.none` when no row matches. It accepts the same filters, projections and ordering as `findMany`, with a fixed SQL limit of one. Supply ordering when several rows can match and the choice matters. SQL and schema failures remain in the error channel.

Every repository method that filters takes the same `where` grammar and compiles it the same way: `findMany`, `findOne`, `count`, `select`, `aggregate`, `latestPerGroup`, `deleteBatched` and the unversioned `delete`. A filter entry that one method refuses, every method refuses. Deletes add one rule: `delete` and `deleteBatched` need at least one defined entry or `allRows`, so a filter with a defined entry deletes the rows it reads.

Filter entries are joined with `AND`. A field value uses equality; a null filter matches SQL `NULL`, and an omitted or `undefined` value leaves the field unconstrained. Filters use decoded field values, so `amount` takes a number. Selected results are decoded records with the selected fields' types; this function returns `Array<{ readonly name: string; readonly amount: number }>`.

A delete needs at least one defined entry. `delete` and `deleteBatched` given `{}`, or a filter whose entries are all `undefined` such as `{ ownerId: undefined }`, fail with `SchemaError` and remove nothing, so an optional value that turns out absent cannot empty the table. TypeScript refuses `{}` and a filter whose every entry may be `undefined`. To delete every row, pass `allRows`:

```ts
import { allRows } from "@shivaedev/sql/allRows.ts";

yield* lines.delete(allRows);
```

`deleteBatched` takes it as `where: allRows` to purge every row.

Use `{ in: values }` to match any value in a list, alongside equality entries:

```ts
yield* lines.findMany({ where: { id: { in: [1, 3, 5] }, amount: 52 } });
```

Each list value uses the field's codec and decoded type. An empty list matches no rows. A plain array remains an equality value for an array-typed field. The list stands alone as its field's filter: the types refuse another key beside `in`, such as a range or `not`, and every method fails with `SchemaError` instead of running with the list alone.

Use `{ not: null }` on a field whose type admits null to match the rows that hold a value, as SQL `IS NOT NULL`:

```ts
yield* lines.findMany({ where: { note: { not: null } } });
```

It stands alone as the field's filter and combines with the other fields' entries. A field that cannot be null and another value after `not` fail with `SchemaError`.

A value accepted by the field's decoded schema uses equality through its codec before filter operators are considered. For a JSONB field whose schema accepts `{ gt: 7 }`, `{ in: [7] }` or `{ not: null }`, those objects compare as JSON values. An object is an operator filter only when the field's decoded schema does not accept it. A nullable field's `null` equality matches SQL NULL, including on JSONB columns; it does not match JSON null. This rule applies to every method.

Use `count` with the same `where` shape as `findMany` to return the matching row count decoded as a number:

```ts
yield* lines.count({ where: { amount: { in: [20, 52] }, note: null } });
yield* lines.count();
```

Omitting `where` counts every row. An empty table returns `0`.

Use `tupleIn` to match several fields together against a list of tuples:

```ts
import { tupleIn } from "@shivaedev/sql/tupleIn.ts";

yield* lines.findMany({
  where: {
    ...tupleIn(InvoiceLine, ["name", "amount"], [["Consulting", 52], ["Travel", 20]], { name: "text", amount: "text" }),
    note: null,
  },
  select: ["name", "amount"],
});
```

Each tuple matches all its fields together, so this filter does not match `("Consulting", 20)`. The field list has at least two model fields, and each tuple's length and decoded types follow that list. Every value passes through its field codec. Spread the filter beside other entries to combine them with `AND`, or pass it directly as `where`. The same filter works in `select` and unversioned `delete`. An empty tuple list matches nothing, including deleting no rows. On PostgreSQL, the fourth argument names each stored column’s scalar type using the names in `PgTypes.OID`, such as `text`, `int4` (integer), `int8` (bigint), `uuid`, `numeric` and `timestamptz`. Choose the database type, independently of the model’s decoded type: this example stores amounts as text. The helper binds one array per column, casts it to the declared type and matches through `unnest`; duplicate tuples do not duplicate results, and null tuple entries retain ordinary equality semantics. Array-valued and custom PostgreSQL columns use explicit native SQL.

Use `gt`, `gte`, `lt` and `lte` for exclusive or inclusive bounds, and `like` for a text pattern:

```ts
yield* lines.findMany({
  where: { id: { gte: 2, lt: 10 }, name: { like: "Consult%" } },
  select: ["id", "name"],
  orderBy: { field: "id", direction: "asc" },
});
```

Bounds use decoded strings, numbers, bigints, `BigDecimal`, `Date` or `DateTime.Utc` values and run through the field codec. For a `timestamptz` field modeled with `Schema.Date`, use `{ gte: new Date("2026-10-25T00:00:00Z"), lt: new Date("2026-10-26T00:00:00Z") }` to read a UTC day. Multiple operators on a field are joined with `AND`. `like` takes text, with PostgreSQL's case-sensitive `%` and `_` wildcards; patterns are bound parameters. Invalid operand types fail with `SchemaError`. Repositories query one table.

`select` is a nonempty tuple of model field names. Leave it out to select all model fields. `orderBy` takes one `{ field, direction }` object or a nonempty list of them, applied in list order, with `asc` or `desc` for each direction; `limit` takes a nonnegative integer, and zero returns an empty list. Unknown selected or sorted field names passed at runtime fail with `SchemaError`, as do unknown filter keys with a defined value. Filter entries with `undefined` values are omitted before field validation. Use `aggregate` for grouped summaries, and [native SQL with composed schemas](https://github.com/ShivaeDev/platform/blob/main/docs/framework/cross-table-reads.md) for joins, percentiles, `having` or other queries outside these shapes.

If a field codec requires a service, provide it for the query. Filter encoding and selected-row decoding retain their required services in the Effect environment.

### Newest rows per group, distinct-on and grouped aggregates

Use `latestPerGroup` when each parent needs its own row limit, such as the newest 21 runs per repository, workflow and merge-queue flag on a dashboard:

```ts
const recentRuns = yield* runs.latestPerGroup({
  partitionBy: ["repositoryId", "workflow", "mergeQueue"],
  orderBy: [
    { field: "createdAt", direction: "desc" },
    { field: "id", direction: "desc" },
  ],
  limit: 21,
  where: { repositoryId: { in: repositoryIds }, status: "completed" },
});
```

Here `runs` is a repository whose model declares those fields. `partitionBy` and `orderBy` are nonempty lists of model fields, and ordering reuses the same `{ field, direction }` entries as `findMany`. End the ordering with a unique tie-break column (or columns for a composite key) to make membership and order stable when timestamps tie. The repository does not infer a tie-break. `limit` is a nonnegative integer per partition; zero returns no rows, and smaller groups return all their matching rows.

On PostgreSQL, pin every `partitionBy` field in `where` with equality, `null`, an `in` list, or a `tupleIn` over exactly the partition fields to read each group through a `cross join lateral` subquery with its own ordering and limit. Index the partition columns followed by the order columns, with the declared order directions, so each group’s index walk stops after `limit` matching rows. For the example above, pin `workflow` and `mergeQueue` as well as `repositoryId` to use this path. Null pins match null columns, and an empty pinned `in` list returns no rows without querying the database. A partition field filtered by `{ not: null }`, a range or a pattern is not pinned.

Otherwise, the typed `where` filter runs before `row_number() over (partition by ... order by ...)` ranks matching rows, and the outer query keeps ranks up to `limit`. Both paths encode filter values through their field schemas, decode all model fields without exposing internal columns, and read all matching groups in one statement. Results are ordered by partition columns ascending, then by the declared ordering within each partition.

Choose `latestPerGroup` for up to N complete rows per group. PostgreSQL `DISTINCT ON` is useful when you need exactly one representative row per nonempty group; `latestPerGroup` with `limit: 1` covers that case too. Use `aggregate` for grouped summaries such as time per file, ordered to show the slowest N groups:

```ts
const slowestFiles = yield* results.aggregate({
  groupBy: ["file"],
  aggregates: {
    total: { sum: "durationMs" },
    tests: { count: "*" },
    failed: { boolOr: "failed" },
  },
  orderBy: [{ field: "total", direction: "desc" }],
  limit: 10,
});
```

`groupBy` is a nonempty list of model fields. Each aggregate result name must differ from the group fields. `count: "*"` counts rows; `count: field` counts non-null values. `sum` and `avg` accept number or `BigDecimal` fields, `min` and `max` accept the same ordered fields as range filters, and `boolOr` and `boolAnd` accept boolean fields. Counts decode as numbers; sums and averages decode from text as the field's numeric type, min and max use the field schema, and boolean aggregates decode as booleans. Every aggregate except count is nullable for all-null groups. Group columns use their model schemas, and invalid results fail with `SchemaError`.

An optional `where` uses the `findMany` filters before grouping. `orderBy` is a list of group fields or aggregate result names, and `limit` is a nonnegative integer over the resulting groups. Unknown group, aggregate operand, filter or sort fields passed at runtime fail with `SchemaError` before SQL executes. Use native SQL for percentiles, `having`, joins and other queries outside this shape.

### Copy query results into another table

To copy a query directly into another table, prepare a select and map each target insert field to a projected source field:

```ts
const copied = yield* archive.insertFromSelect(
  lines.select({
    where: { amount: 52 },
    select: ["name", "amount", "note"],
    orderBy: { field: "name", direction: "asc" },
    limit: 20,
  }),
  { name: "name", amount: "amount", note: "note" },
);
```

Here `archive` is another unversioned `InvoiceLine` repository with its own table. `select` takes the same query options as `findMany` and prepares an Effect SQL fragment without reading rows into the application. `insertFromSelect(source, columns)` executes one `INSERT ... SELECT ... RETURNING` statement and returns Schema-decoded target model instances, including generated fields. The mapping requires all required target insert fields, allows optional insert fields, and checks source projection names plus decoded and encoded field types. Values move within SQL, so source decoding and target input encoding do not run; compatible schemas must describe compatible database storage.

A repository configured with `conflictColumns` also exposes `insertFromSelectOrIgnore(source, columns)`. It uses the same conflict columns and optional `conflictWhere` predicate as `insertOrIgnore`, skips existing keys, and returns only inserted rows. An empty source returns `[]`. Both writes join `transact` and roll back with it. Source filter encoding services and target result decoding services remain in the write's Effect environment.

### Native SQL list predicates

`inValues(column, values)` from `@shivaedev/sql/inValues.ts` returns an Effect requiring the native `SqlClient`. It builds a native SQL fragment: an empty list matches nothing, and a non-empty list binds each value as a parameter. Pass a column name or a native fragment for a qualified column. Keep request encoding, result decoding and the SQL itself in native `SqlSchema`:

```ts
import { SqlClient, SqlSchema } from "effect/sql";
import { inValues } from "@shivaedev/sql/inValues.ts";

const sql = yield* SqlClient.SqlClient;
const paymentsBySequence = SqlSchema.findAll({
	Request: Schema.Array(Payment.fields.sequence),
	Result: Schema.Struct({ sequence: Payment.fields.sequence }),
	execute: (sequences) => Effect.gen(function* () {
		const predicate = yield* inValues(sql`p.${sql("sequence")}`, sequences);
		return yield* sql`select p.sequence from payments p where ${predicate}`;
	}),
});

const rows = yield* paymentsBySequence([]);
```

`rows` is empty even when the table contains payments. The helper takes its column explicitly and leaves native `SqlSchema` visible. Use native SQL with composed schemas for joins; this helper adds no query layer or typed join.

### Keyset pages over native SQL

`keysetPage` builds seek and ordering fragments and asks your `read` callback for one extra row. It returns `{ rows, next }`, where `next` is an `Option` containing the last returned row's cursor only when another row exists. Your query keeps its predicates, joins and result schema. The helper builds native statement fragments without reading `SqlClient`; its service requirements come from your `read` callback:

```ts
import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { keysetPage } from "@shivaedev/sql/keysetPage.ts";

const Cursor = Schema.Struct({ at: Schema.String, id: Schema.Number });
const PageRow = Schema.Struct({ id: Schema.Number, cursorAt: Schema.String, updatedAt: Schema.Date });

const listNotes = Effect.fnUntraced(function* (owner: string, after?: typeof Cursor.Type) {
	const sql = yield* SqlClient.SqlClient;
	return yield* keysetPage({
		limit: 20,
		after,
		orderBy: [{ column: sql`n.updated_at`, direction: "desc", value: (cursor: typeof Cursor.Type) => cursor.at }],
		tieBreaker: { column: sql`n.id`, direction: "desc", value: (cursor) => cursor.id },
		cursorFor: (row: typeof PageRow.Type) => ({ at: row.cursorAt, id: row.id }),
		read: ({ seek, orderBy, limit }) =>
			sql`select n.id, n.updated_at as "updatedAt", to_json(n.updated_at) #>> '{}' as "cursorAt"
				from notes n where n.owner = ${owner} and ${seek} order by ${orderBy} limit ${limit}`.pipe(
				Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(PageRow))),
			),
	});
});
```

All ordering expressions must be non-null. The required `tieBreaker` must be unique across the query's rows, normally a primary key; the caller owns that database constraint. It is appended to `orderBy`, which can be empty when the unique key alone orders the list. Each column can be a name or a native fragment, and each direction can be `asc` or `desc`, including mixed directions. `read` must apply the supplied seek predicate, ordering and lookahead limit. Page sizes must be positive safe integers smaller than `Number.MAX_SAFE_INTEGER`; invalid sizes fail with `SchemaError` before `read` runs.

Keep timestamp continuation values separate from decoded dates: the example projects the PostgreSQL `timestamptz` value as exact text with `to_json`, retaining microseconds while the display field uses `Schema.Date`. Order and compare the original timestamp column, and return the text unchanged through `cursorFor`. Cursor values accept strings, numbers, bigints and booleans, excluding `Date` and null. Cursor encoding and request validation stay with the caller. Reuse the same predicates and ordering on subsequent requests. This is a page read, with no snapshot or live infinite-list behavior.

### Composite keys and idempotent writes

A generated app can ingest the same reading more than once. Declare the table's primary key with an `idColumn` tuple and its unique conflict key with `conflictColumns`:

```ts
class Reading extends Model.Class<Reading>("Reading")({
	source: Schema.String,
	sequence: Schema.NumberFromString,
	amount: Schema.NumberFromString,
	label: Schema.String,
}) {}

const ingest = Effect.gen(function* () {
	const readings = yield* makeRepository(Reading, {
		tableName: "readings",
		idColumn: ["source", "sequence"],
		conflictColumns: ["source", "sequence"],
	});
	const input = { source: "meter", sequence: 1, amount: 52, label: "Imported" };
	const inserted = yield* readings.insertOrIgnore(input);
	const saved = yield* readings.upsert({ ...input, amount: 60 }, { updateColumns: ["amount"] });
	const found = yield* readings.findById({ source: "meter", sequence: 1 });
	return { inserted, saved, found };
});
```

The application creates `readings` with `PRIMARY KEY (source, sequence)`; `sequence` and `amount` are text columns for these codecs. Composite keys contain at least two model fields. `findById` and `delete` take an object containing every key field and encode each through its field schema. `update` and `updateVoid` use the full key from the model's update input and leave the key columns unchanged. Missing key fields fail with `SchemaError` before SQL runs. A scalar `idColumn` keeps native CRUD signatures. Writes announce a composite row as the table name, a colon and a JSON array of the returned key values in `idColumn` order, such as `readings:["meter","1"]`; a PostgreSQL `bigint` key value appears as its decimal string. Use `compositeRecordKey` to derive a matching subscription key from a decoded row:

```ts
import { compositeRecordKey } from "@shivaedev/sql/compositeRecordKey.ts";

const key = yield* compositeRecordKey(
	Reading,
	{ tableName: "readings", idColumn: ["source", "sequence"] },
	{ source: "meter", sequence: 1 },
);
```

Pass `[key]` to native Reactivity subscriptions or `invalidateOnCommit`. The helper encodes only the named key fields through the model's select schemas, in `idColumn` order, so decoded `NumberFromString` fields and bigint ids match the writer's stored key values. Codec encoding services remain in the Effect environment, and encoding failures are typed `SchemaError`. It also unwraps native PostgreSQL parameters such as `int8`. The low-level `compositeId` from `@shivaedev/changes/keys.ts` continues to accept stored values in that same column order.

`conflictColumns` is a nonempty tuple of inserted model fields backed by a database unique constraint or primary key. It can differ from the primary key, including a unique external key beside a generated ID. Declaring it adds these methods:

| Method               | Input                                                                | Result                                                                                         |
| -------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `insertOrIgnore`     | Model insert input                                                   | `Option.some` of the decoded inserted model, or `Option.none` when the declared key conflicts. |
| `upsert`             | Model insert input and `{ updateColumns: [...] }`                    | `{ row, inserted }`, with the decoded model and a boolean identifying an insert.               |
| `insertManyOrIgnore` | Readonly array of model insert inputs                                | Decoded inserted models; conflicting rows are omitted.                                         |
| `upsertMany`         | Readonly array of model insert inputs and `{ updateColumns: [...] }` | An array of `{ row, inserted }` results.                                                       |

All four methods encode with the model's insert schema and retain its codec services. `upsert` and `upsertMany` require a nonempty list of inserted, updateable fields; primary-key, conflict-key and generated fields are excluded. String entries replace those columns with their incoming encoded values on conflict. Other stored values stay intact. A selected optional field must be present in every encoded input. Unknown, empty, protected or absent update columns fail with `SchemaError`. A violation of another unique constraint remains a native `SqlError`.

For a partial unique index such as `CREATE UNIQUE INDEX ON entries (a, b) WHERE kind = 'x'`, add `conflictWhere` beside `conflictColumns`:

```ts
const entries = yield* makeRepository(Entry, {
  tableName: "entries",
  conflictColumns: ["a", "b"],
  conflictWhere: { kind: "x" },
});
const inserted = yield* entries.insertManyOrIgnore(inputs);
```

All four conflict methods use this target, producing `ON CONFLICT (a, b) WHERE kind = 'x'` before `DO NOTHING` or `DO UPDATE SET ...`, followed by `RETURNING`. `conflictWhere` uses typed equality entries like `findMany.where`: decoded field values pass through their field codecs. PostgreSQL quotes the encoded target values in one preliminary query so the conflict target contains constants and matches the partial index under both default and generic plans. Insert values and `updateWhere` operands remain bound parameters. Rows outside the index predicate can insert with the same key. A target that matches no unique index fails with native `SqlError` in the error channel. Use native `SqlClient` and `SqlSchema` for SQL expressions or other conflict policies.

Declare conflict behavior per field in the same `updateColumns` list:

```ts
const saved = yield* counters.upsert(incoming, {
	updateColumns: [
		{ column: "count", mode: "add" },
		{ column: "label", mode: "keepOnNull" },
		"note",
	],
});
```

`add` computes the stored column plus its incoming encoded value inside the conflict update, so concurrent increments from separate PostgreSQL connections all count. Its model field must decode to a number, bigint or `BigDecimal`; choose a storage codec and SQL column that support native addition. `keepOnNull` uses the incoming value when it is non-null and keeps the stored value when it is SQL `NULL`. A string entry still replaces the field. Inserts use the incoming values directly. These entries also work in `upsertMany` and with `updateWhere`, and publish the same record and old/new bucket keys as other repository writes.

On PostgreSQL, pass `updateWhere` to conditionally apply the update branch:

```ts
const result = yield* pullRequests.upsert(incoming, {
  updateColumns: ["title", "updated_at"],
  updateWhere: { updated_at: { lt: { excluded: "updated_at" } } },
});
```

`updateWhere` uses the repository filter shape: equality, `in`, ranges and text patterns combine with AND. A field names the stored column; `{ excluded: "field" }` refers to an incoming column of the same decoded type, in equality or range operands. The reference stands alone in its object; a key beside `excluded` fails with `SchemaError`. Literal values pass through their field codecs. The condition becomes `DO UPDATE SET ... WHERE ...`, separate from the index predicate `conflictWhere`, and does not restrict inserts. PostgreSQL evaluates it while holding the conflicting row lock, so an older or equal incoming timestamp cannot overwrite a newer stored revision.

On PostgreSQL, `upsert` returns `{ row, inserted }`: `row` is the decoded model and `inserted` is `true` for an insert and `false` for an update. Read the model from `saved.row` or destructure `{ row }`. `upsertMany` returns the same shape for each returned row. `UpsertRow` is exported from `@shivaedev/sql/upsertResult.ts`.

With `updateWhere`, the typed result is `{ _tag: "Inserted", row, inserted: true }`, `{ _tag: "Updated", row, inserted: false }` or `{ _tag: "Unchanged" }`. Unchanged results carry no row and announce no change keys. `UpsertFilter` and `UpsertResult` are exported from `@shivaedev/sql/conditionalUpsert.ts`.

`upsertMany(inputs, { updateColumns, updateWhere })` accepts the same condition and returns one tagged result per input, in input order. It executes one statement per input inside one transaction, so a later failure rolls back earlier writes. This uses more database round trips than an unconditional batch. Other batch calls use the chunked statements described below.

Versioned repositories with `conflictColumns` offer `insertOrIgnore`, including optional `conflictWhere`; other conflict writes remain unavailable because they would overwrite rows without comparing versions. `versionColumn` accepts a scalar or composite `idColumn`.

### Batch writes

Every unversioned repository also offers `insertMany(inputs)`, without requiring `conflictColumns`. Each batch method accepts a readonly array of decoded model insert inputs. `insertMany` and `insertManyOrIgnore` return decoded models; `upsertMany` returns `{ row, inserted }` results, or the tagged outcomes described above when conditional. Empty inputs return `[]` without writing.

```ts
const saved = yield* readings.upsertMany(
  [
    { source: "meter", sequence: 1, amount: 60, label: "Imported" },
    { source: "meter", sequence: 2, amount: 75, label: "Imported" },
  ],
  { updateColumns: ["amount"] },
);
```

Unconditional batch writes use one `INSERT ... RETURNING` statement per chunk, with at most 1,000 rows and 10,000 bind parameters per statement, below PostgreSQL's 65,535 parameter limit. Missing optional fields use SQL `DEFAULT`; an explicit null stays null. Return values contain the rows returned by the database, with ignored conflicts omitted. PostgreSQL's native conflict rules apply within each chunk, including an error when an upsert tries to update the same stored row twice.

Each batch call starts `transact`, so a later chunk failure rolls back earlier chunks. A surrounding `transact` groups several calls into one commit and one deduplicated change batch.

### Retention purges

On PostgreSQL, `deleteBatched({ where, batchSize, maxRows, pause })` removes matching rows in independently committed transactions and returns the number removed. `where` uses the same encoded filters as `findMany`, including comparisons, and needs a defined entry or `allRows`. Each batch deletes at most `batchSize` rows; the last batch shrinks to respect `maxRows`. `batchSize` is a positive safe integer and `maxRows` is a nonnegative safe integer. A zero cap or no matching rows returns zero without announcing changes.

Each nonempty batch publishes one collection-wide change hint after commit, so table, item and bucket subscribers refresh after each batch. The hint has a constant size and does not enumerate deleted records or bucket values. Viewers keep their existing query permissions; a refresh does not require access to the whole table. A later failure rolls back only its batch and its hint; earlier batches remain committed. SQL failures remain typed `SqlError` and invalid limits fail with `SchemaError`.

`pause` is an Effect duration between full batches while the cap permits more work. The method holds a PostgreSQL session advisory lock for the run; another purge of that table skips and returns zero, even when called through another repository instance. The lock is released on completion, failure or interruption. The run reserves one connection for the lock and uses another for batch transactions: allow at least two pool connections, plus capacity for other work. Use a direct PostgreSQL connection or session pooling, since transaction pooling cannot preserve session locks. Rows locked by other transactions are skipped and can be removed by a later run. Purges have no ordering guarantee.

Call it outside `transact` and native transactions so each batch can commit independently. Calling it inside either, or on another SQL driver, fails with `BatchedDeleteUnavailable` from `@shivaedev/sql/batchedDelete.ts`, whose `reason` is `"transaction"` or `"dialect"`.

An hourly job can bound retention work without keeping one large transaction open:

```ts
import { Clock, Effect } from "effect";
import { defineSchedule } from "@shivaedev/jobs/server/defineSchedule.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { AuditEntry } from "./models.ts";

export const PurgeAudit = defineSchedule({
	name: "purge-audit",
	cron: "0 * * * *",
}).run(
	Effect.gen(function* () {
		const audit = yield* makeRepository(AuditEntry, { tableName: "audit_entries" });
		const now = yield* Clock.currentTimeMillis;
		const removed = yield* audit.deleteBatched({
			where: { createdAt: { lt: new Date(now - 30 * 24 * 60 * 60 * 1_000) } },
			batchSize: 1_000,
			maxRows: 50_000,
			pause: "100 millis",
		});
		yield* Effect.log({ removed });
	}),
);
```

Here the application's `AuditEntry` model has a `createdAt` field decoded as `Date`. Register `PurgeAudit` in the jobs Layer's `jobs` list and provide the database and change-feed Layers to the worker.

#### Whole groups across tables

Use `deleteGroupsBatched` from `@shivaedev/sql/deleteGroupsBatched.ts` when a parent and its children must fit together. Keep `repository.deleteBatched` for single-table purges with constant-size collection hints. The grouped helper takes the same `batchSize`, `maxRows` and `pause`, plus a parent `tableName`, `select(limit)` and `delete(value)` callbacks. It shares the parent table's purge lock with single-table runs and requires PostgreSQL, at least two pool connections and a call outside transactions.

`select` runs inside each batch transaction and returns an ordered array of `{ value, rowCount }`. Return at most `limit` candidates, with a positive safe-integer count including every parent and child row that `delete` will remove. Lock candidate parents with native SQL, and have concurrent group writers take the same parent lock before changing children, so counts remain accurate through deletion. Count rows in a separate statement after acquiring the parent locks, as below, to include changes committed before lock acquisition. The helper selects the longest prefix that fits the smaller of the batch budget and the remaining total budget; it never splits a group or skips past an oversized first group. If no group fits, the run returns the count already removed. A partially filled batch can be followed by another batch after `pause`.

```ts
import { Effect } from "effect";
import { deleteGroupsBatched } from "@shivaedev/sql/deleteGroupsBatched.ts";
import { inValues } from "@shivaedev/sql/inValues.ts";

const removed = yield* deleteGroupsBatched({
  tableName: "runs",
  batchSize: 1_000,
  maxRows: 50_000,
  pause: "100 millis",
  select: (limit) => Effect.gen(function* () {
    const locked = yield* sql<{ id: number }>`
      select id from runs where finished_at < ${cutoff}
      order by id limit ${limit} for update skip locked`;
    const selected = yield* inValues(sql`r.id`, locked.map(({ id }) => id));
    return yield* sql<{ value: number; rowCount: number }>`
      select r.id as value,
        (1 + (select count(*) from run_steps s where s.run_id = r.id))::int as "rowCount"
      from runs r where ${selected} order by r.id`;
  }),
  delete: (runId) => Effect.gen(function* () {
    yield* steps.delete({ runId });
    yield* runs.delete(runId);
  }),
});
```

Here `sql` is the native client and `steps` and `runs` are repositories. The callbacks own eligibility, group membership, locking and accurate row counts; the helper owns budget selection and the independent commit boundary. Use repository deletes for each table, including children, so deleted items and declared owner buckets refresh after each committed batch. Unaffected owner readers receive no deleted identities. Raw SQL deletes instead need explicit `invalidateOnCommit` keys. A failure anywhere in a batch discards all of that batch's deletes and announcements, including earlier groups in the same batch; previous committed batches and refreshes remain. Callback failures and required services remain in the returned Effect, alongside SQL, schema and purge-availability errors.

### Optimistic concurrency

Declare a numeric version field in the model's select and update variants, leave it out of insert, and select it with `versionColumn`:

```ts
class Document extends Model.Class<Document>("Document")({
	id: Schema.String,
	ownerId: Schema.String,
	name: Schema.String,
	lockVersion: Model.Field({ select: Schema.Number, update: Schema.Number, json: Schema.Number }),
}) {}

const makeDocuments = makeRepository(Document, {
	tableName: "documents",
	idColumn: ["id", "ownerId"],
	conflictColumns: ["id"],
	versionColumn: "lockVersion",
});

const reviseDocument = Effect.gen(function* () {
	const documents = yield* makeDocuments;
	const key = { id: `${yield* Random.nextInt}:${yield* Random.nextInt}`, ownerId: "current-owner" };
	yield* documents.insertOrIgnore({ ...key, name: "Draft" });
	const original = yield* documents.findById(key);
	const saved = yield* documents.update({ ...original, name: "Published" });
	yield* documents.delete(key, saved.lockVersion);
});
```

The application creates the integer version column; no database default is required. `insert`, `insertVoid` and `insertOrIgnore` initialize it to `0`. The version field must encode and decode numbers without codec services, be required in updates, and differ from every primary key column. The example uses a unique `id` constraint so a retried creation returns `Option.none()` without reading or changing the existing row.

`update` and `updateVoid` treat the input's version as the version the caller read. Their single SQL statement matches every key column and the expected version and increments the stored version by one. With the composite key above, every write includes the owner. `update` returns the decoded model with the new version. `delete(key, expectedVersion)` matches every key column and the expected version before removing the row; it requires the expected version for a versioned repository.

A stale version or missing row fails with `OptimisticConcurrencyError` in the error channel for `update`, `updateVoid` and `delete`. Import it from `@shivaedev/sql/repository.ts`; its fields are `tableName`, `id`, `expectedVersion` and `reason: "missing" | "stale"`. For a composite key, `id` holds the full key object. Only a zero-row write triggers a read under that same full key to classify the failure: an absent key is `missing`, an existing key is `stale`. A row under another owner is `missing`, with no stored version or row data exposed. Two concurrent writers using the same read version produce one successful update and one conflict, and the losing write leaves the winner's data intact. An operation of `@shivaedev/contract` that lets this failure reach the end of its `run` answers its caller with the shared `Conflict`, so a command needs no mapping of its own.

These writes use SQL `RETURNING`. Repositories without `versionColumn` retain native CRUD signatures and behavior.

A partial versioned update includes the primary key, expected version and chosen values:

```ts
yield* documents.update({ ...key, lockVersion: 0, name: "Published" }, { columns: ["name"] });
yield* documents.updateVoid({ ...key, lockVersion: 1, name: "Final" }, { columns: ["name"] });
```

Only the chosen columns are assigned, and the version increments once. Other values need not be read or sent back. The version is required and cannot appear in `columns`. Stale partial writes fail with the same `OptimisticConcurrencyError` and leave the row unchanged.

### Ordered children under a parent

`makeOrderedChildren` from `@shivaedev/sql/makeOrderedChildren.ts` uses a PostgreSQL parent-row lock to serialize `append`, `move` and `reorder` for that parent:

```ts
const orderedDays = yield* makeOrderedChildren(Day, {
 tableName: "days",
 parentColumn: "planId",
 parentTable: "plans",
 positionColumn: "position",
 versionColumn: "version",
});

yield* orderedDays.append(planId, { id: dayId, name: "Training" });
yield* orderedDays.move(planId, dayId, 0);
yield* orderedDays.reorder(planId, [thirdDayId, dayId, secondDayId]);
```

The native model declares the parent field and numeric position in its insert variant, and keeps its ID in select and update. Like a repository, the helper keys children by the model's `id` field and names its spans after the table, such as `days.reorder`; pass `idColumn` for a different key, which a model without an `id` field must do or the call does not compile, and `spanPrefix` to name the spans differently. It locks the parent row by the parent table's `id` column unless `parentIdColumn` names another. When configured, the version field follows the versioned repository convention above. `append` supplies the parent and next position, starting at zero for an empty parent, and initializes the configured version to zero. `move` takes a zero-based destination and shifts siblings. `reorder` takes exactly the IDs currently under that parent, once each. These two operations assign positions in one statement without touching content or versions, so an existing versioned edit can still save. They fail with `ChildOrderError` from `@shivaedev/sql/orderedChildStatements.ts` for `membership` or `position`; a missing parent fails with `NoSuchElementError`.

The lock is held until the transaction commits, including when called inside `transact`. A concurrent reorder of that parent waits. Use these helpers for ordering writes under the same parent. The application owns the parent foreign key and DDL; if positions are unique within a parent, declare `UNIQUE (plan_id, position) DEFERRABLE INITIALLY DEFERRED` so positions can swap within the transaction.

### Transactions and invalidation

```ts
import { transact } from "@shivaedev/sql/transact.ts";

const saveInvoiceLine = (input: typeof InvoiceLine.update.Type) =>
	Effect.gen(function* () {
		const lines = yield* makeInvoiceLines;
		const saved = yield* lines.update(input);
		return saved;
	}).pipe(transact());
```

`transact` wraps native `sql.withTransaction` and keeps the body's typed failures and service requirements. Without options, a `SqlError` from the body or the `COMMIT` stays in the error channel unchanged. Pass `transact({ onSqlError })` to map every `SqlError` instead, for example with [`mapSqlError`](#errors-and-storage-limits) to turn named constraints into domain errors. `invalidateOnCommit` records derived reader keys that a repository or command declaration does not already name; after the owning outermost commit, they are deduplicated and passed to native `Reactivity.invalidate` once. The record `{ invoiceLines: [1] }` marks `"invoiceLines"` and `"invoiceLines:1"`. An array such as `["invoiceLines:1"]` marks only those keys.

Arrays also accept typed keys from `collection`: a list key refreshes list subscribers, an item key refreshes that item and its list, and a bucket key refreshes that bucket. Subscribers register these keys through `readKeys` from `@shivaedev/changes/keys.ts`. Typed keys may share an array with raw Reactivity keys; raw keys keep their native identity.

For a raw SQL writer, declare affected records and buckets once with `changes` from `@shivaedev/sql/changes.ts`, grouped by their SQL table name. The returned declaration's `record()` action uses the same transaction boundary as repository writes:

```ts
import { changes } from "@shivaedev/sql/changes.ts";

const moved = changes({
  notes: [notes.item(id), notes.bucket.listId(oldList), notes.bucket.listId(newList), notes.bucket.owner(owner)],
});

yield* Effect.gen(function* () {
  yield* sql`update notes set "listId" = ${newList} where id = ${id}`;
  yield* moved.record();
}).pipe(transact());
```

Use `moved.record({ publication: "local" })` to refresh local readers after commit without cross-process publication. `invalidateOnCommit(keys, { publication: "local" })` accepts the same typed option. The default is `"shared"`. Local and shared keys can coexist in one transaction; a key recorded both ways publishes once. Rollback discards both kinds. The option applies to that recording, so other writers in the transaction can still publish shared keys.

Mark bucket fields on the model with `bucket` from `@shivaedev/changes/buckets.ts`:

```ts
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection, invalidationKeys } from "@shivaedev/changes/keys.ts";

class Note extends Model.Class<Note>("Note")({
	id: Schema.Number,
	listId: bucket(Schema.Number),
	owner: bucket(Schema.String),
	title: Schema.String,
}) {}

const notes = collection("notes", Note.fields.id, { listId: Note.fields.listId, owner: Note.fields.owner });
const makeNotes = makeRepository(Note, { collection: notes });
```

Pass the contract collection as the repository's `collection` option when the model has buckets. The collection names the table: `collection("water_entries", ...)` makes a repository on `water_entries`, and `tableName` is not accepted beside it, so the two names cannot disagree. Registration dies with `BucketRegistrationError` if the collection is missing or its bucket field names differ from the model's annotated fields. Its message says what to change: the collection the repository needs, or both field lists. Registration also rejects annotated fields whose decoded schemas cannot produce key values, naming them in `invalidFields`, before any write. Use explicit string or number schemas and refinements instead of opaque declarations; nullable and optional wrappers remain supported. Repositories without buckets may omit the collection and name their table with `tableName`. Every inserted, updated or deleted row announces its record key and each declared bucket from the old and new stored values. An insert belongs only to its new buckets; a move announces both sides; a delete announces the old buckets. Bucket codecs decode stored values before producing keys, so a `bucket(Schema.NumberFromString)` field matches a numeric query bucket even when stored as text. Nullable and optional bucket values contribute no key when absent. Bucket codecs must need no services and decode to strings, numbers or absent values.

A bucket can also span an ordered tuple of columns, declared on the collection rather than the model. Here a diary listens per owner and per owner and day:

```ts
class Entry extends Model.Class<Entry>("Entry")({
	day: Schema.NullOr(Schema.Number),
	id: Schema.Number,
	note: Schema.String,
	ownerId: bucket(Schema.String),
}) {}

const entries = collection("entries", Entry.fields.id, { ownerId: Entry.fields.ownerId }, { ownerDay: ["ownerId", "day"] });
const makeEntries = makeRepository(Entry, { collection: entries });
```

A query of alice's entries for day 1 reads `entries.bucket.ownerDay({ ownerId: "alice", day: 1 })` and reruns only for writes to that owner and day; a write by alice on day 2 or by bob on day 1 leaves it alone. A query of all of alice's entries reads `entries.bucket.ownerId("alice")`. Choose a single-column bucket when readers filter by one column and a tuple bucket when they filter by all of its columns together. A repository read whose filter pins every column of the tuple listens on it, as [live reads](#live-reads-listen-on-what-they-filter-by) describe. Repository writes announce each tuple from the row's old and new stored values in the same before-commit path as single-column buckets: an insert announces its new tuple, a delete its old one, and an update both when any column of the tuple changed. A tuple with an absent value, such as an entry without a day, announces no key. Each column decodes through its model field's codec, and its columns need no `bucket` annotation. Registration dies with `BucketRegistrationError`, naming the columns as `tuple.column` in `invalidTupleColumns`, when a tuple names a column the model lacks or one that cannot decode to a string, number or absent value. A raw writer records a tuple key through `changes` like any other bucket key.

Bucket writes require PostgreSQL 18 or later: native `RETURNING old` supplies old values atomically, including for conflict updates. Repositories without single-column or tuple buckets keep their existing SQL dialect support. Bulk writes keep every record and bucket key; the PostgreSQL publisher splits large batches into NOTIFY payloads.

Record and bucket keys that must commit atomically with a write come from this model and repository path. A command's `invalidates` runs after its handler returns and uses a separate publication transaction. Failed publication retries twice with 50 ms and 100 ms backoffs. If those attempts fail, `postgresChanges` resynchronizes local live streams and broadcasts Resync on its change channel. If PostgreSQL also rejects the broadcast or cannot be reached, local streams still resynchronize, but healthy listeners on other hosts can miss the write until they reconnect or otherwise reconcile. The failure is logged; NOTIFY provides no durable replay.

The transaction rules follow the database owner:

- A typed failure or interruption before commit rolls back and announces nothing. A failed deferred `COMMIT` fails with its `SqlError`, mapped by `onSqlError` when one is given, and also announces nothing.
- A nested `transact` on the same client uses a native savepoint. Its successful keys join the outer set; a rolled-back savepoint's keys are discarded.
- A transaction on a second client commits independently. Its keys publish when that client commits, even if the enclosing client's transaction later rolls back.
- Keys belong to the `SqlClient` in the recording Effect's context. Entering another client's transaction does not move an existing client's keys. Re-entering a still-open transaction on the original client joins its own savepoint.
- Recording from a fiber after its transaction finishes dies. Record every changed key before the body returns.

Begin the outermost changed transaction with `transact`. Native read-only and raw SQL transactions remain supported. Both `transact` and `invalidateOnCommit` refuse an unowned native outer transaction at runtime. Outside a transaction, `invalidateOnCommit` publishes immediately.

PostgreSQL commit visibility decides publication even when a caller is interrupted while `COMMIT` is in flight: if the database commits, keys publish and the caller remains interrupted. If invalidation itself fails after commit, the failure is logged and the committed result stands. Do not treat a notification failure as evidence that the write can be retried safely.

For the generic ownership mechanism, read [commit-bound changes](https://github.com/ShivaeDev/platform/blob/main/docs/framework/changes.md). Reactivity keys are local reader invalidation; an application's cross-process or browser delivery belongs at its delivery boundary.

### Live reads listen on what they filter by

A live query that declares no keys listens on what its repository reads pin. `findById`, `findOne`, `findMany`, `select`, `count`, `aggregate` and `latestPerGroup` name that key from their arguments with `recordRead(keys, { inferred: true })` from `@shivaedev/changes/readRecorder.ts` before they send their statement. A query that declares keys in `reads`, `serverReads` or `readsCollections` listens on them exactly as declared, and these inferred keys are ignored. The key is the same string the table's repository writes announce:

- When the filter pins every id column by equality or `in`, the read listens on each row it names. A composite id is keyed by its encoded values, the way writes key the row.
- Otherwise, when it pins a `bucket` column, or every column of a tuple bucket, by equality or `in`, the read listens on that bucket's keys: one key per pinned value, or per combination of pinned values for a tuple. A tuple pinned only in part pins nothing, so the read falls back to a single-column bucket it pins.
- When it pins several buckets, a bucket whose columns all belong to another pinned bucket gives way to it, because it hears every write the other hears and more: alice's entries for day 1 listen on `ownerDay`, never on `ownerId`. Among the rest, the read listens on the bucket with the fewest keys. Any pinned bucket hears every write that can change the result, because the filter matches only rows whose pinned columns hold one of the pinned values, and a write announces every bucket of its old and new row.
- Otherwise it listens on the table.

`null`, `{ not: null }`, an `in` list that holds `null`, comparisons and `like` pin nothing, because a write to a row without a value announces no bucket key for it. An `in` with no values matches no row and records no key. A bucket pinned to more than 1,000 keys, such as 2 owners and 501 days of an owner-day tuple, is not a candidate, because each key is registered and renewed on every rerun; the read listens on the next bucket that covers it, else the table. Columns other than the chosen one stay coarse: a list filtered by a bucket and a status reruns for any write in that bucket. A read by id plus a bucket listens on the row, which a move out of the bucket still announces. Keys come only from the arguments, never from the returned rows, so a read of a missing row still listens on that row. Outside a live query run the recorder does nothing.

### A raw read names its key at its parameter

A raw SQL read, such as a join, names what it listens on through the parameter it filters by. Interpolate the key itself where the value goes, and write the statement with `readSql` from `@shivaedev/sql/readSql.ts` instead of the native `sql` tag:

```ts
import { readSql } from "@shivaedev/sql/readSql.ts";

const rows = yield* readSql`
	select b.title from books b
	join loans l on l.book = b.id
	where b.shelf = ${books.bucket.shelf(shelf)} and l.reader = ${loans.bucket.reader(reader)}`;
```

`readSql` binds each interpolated bucket key's value, or each row key's id, as an ordinary parameter, here `shelf` and `reader`, and records those keys with `recordRead(keys, { inferred: true })` before the statement is sent. Everything else interpolates as it does in `sql`: values bind as parameters, and fragments and identifiers such as `${sql("books")}` keep their meaning. The keys are the `collection()` keys the tables' writes announce, so this query reruns for a write on that shelf or a loan to that reader, and for no other. It needs `SqlClient` and returns the rows like a statement.

The keys follow the same rules as repository reads: a query that declares `reads`, `serverReads` or `readsCollections` listens exactly as declared and ignores them.

A marked parameter carries one value of one column. A tuple bucket key or a composite row key spans several columns, so `readSql` refuses it: the call does not compile, and a key that reaches it typed as a plain `Key`, `BucketKey` or `ItemKey` fails with `MultiColumnKeyParameter`, which names the key, before anything is recorded or sent. A string-id row key such as `collection("ledger", Schema.String).item(id)` is such a plain `ItemKey`, because an id spelled as `compositeId` spells several values marks the key composite at runtime. When every interpolated key is a single-column key straight from its collection, a bucket key or a numeric-id row key, `MultiColumnKeyParameter` is not in the read's error type, so the read needs no handler for it, for example inside a contract module query. A marked key must be a top-level interpolation of `readSql`. A key inside a nested `sql` fragment, an array or `sql.in` is not recognised: it is not recorded and reaches the driver as a serialised object. `readSql` binds the key's decoded value. A bucket field whose codec stores a different form than its decoded value, such as a string-to-string transform or an enum stored as an integer, binds the wrong value; such a read keeps a plain `sql` parameter and a declared `reads`. A raw read through `sql` names no table and records nothing; a query built from such reads keeps its declared `reads`. When a query that declares no keys finishes a run without recording one, the live host logs a warning that names it.

### PostgreSQL advisory locks

Serialize cooperating jobs inside `transact`:

```ts
import { advisoryXactLock } from "@shivaedev/sql/advisoryXactLock.ts";

const serializeInvoiceJob = (input: typeof InvoiceLine.update.Type) =>
	Effect.gen(function* () {
		yield* advisoryXactLock("jobs:invoice-import");
		yield* saveInvoiceLine(input);
	}).pipe(transact());
```

`advisoryXactLock(key: bigint | string)` waits for PostgreSQL's `pg_advisory_xact_lock` on the current client's transaction. A bigint is passed as a signed 64-bit PostgreSQL key without converting it to a JavaScript number. A string uses PostgreSQL's `hashtextextended(key, 0)` as its bigint key; use the same string in cooperating callers. Hash collisions share a lock. Different keys proceed independently. The lock lasts until commit or rollback, including rollback when the holding fiber is interrupted. Outside a transaction, the function fails with typed `AdvisoryLockOutsideTransaction` from the same module. SQL failures remain typed `SqlError` and follow the surrounding `transact`'s `onSqlError` when it has one.

### Bounded, resumable PostgreSQL backfills

Use `backfillPostgres` from `@shivaedev/sql/backfillPostgres.ts` for data work that needs separate commits. Run it after schema migrations, outside any transaction. The application owns its checkpoint table, the ordered selection and the row transformation. All runners of the same backfill must use the same advisory lock key.

```ts
import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { backfillPostgres } from "@shivaedev/sql/backfillPostgres.ts";
import { invalidateOnCommit } from "@shivaedev/sql/transact.ts";

const capitalizeNames = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	return yield* backfillPostgres({
		batchSize: 100,
		lock: "items:capitalize_names",
		loadProgress: Effect.map(
			sql<{ readonly id: number }>`select last_id as id from backfill_progress where name = 'capitalize_names'`,
			([row]) => row?.id ?? 0,
		),
		select: (after, limit) => sql<{ readonly id: number }>`select id from items where id > ${after} order by id limit ${limit} for update`,
		process: (row) =>
			Effect.gen(function* () {
				yield* sql`update items set name = upper(name) where id = ${row.id}`;
				yield* invalidateOnCommit([`item:${row.id}`]);
			}),
		saveProgress: (last) => sql`insert into backfill_progress (name, last_id) values ('capitalize_names', ${last.id})
			on conflict (name) do update set last_id = excluded.last_id`,
	});
});
```

Create `items` and `backfill_progress` in numbered migrations; the example's checkpoint table has a text primary key `name` and an integer `last_id`. Each batch takes a transaction-scoped advisory lock before `loadProgress`, passes the checkpoint and `batchSize` to `select`, processes rows sequentially and saves progress from the last selected row in that same `transact`. It processes at most `batchSize` rows even if selection returns more; use SQL `LIMIT` to bound reads and locks too. An empty selection finishes the invocation and its result counts rows processed during that invocation, including rows whose transformation made no change. Progress must advance over every selected row, including unchanged rows.

Use repository writes or record raw writes with `invalidateOnCommit`; each committed batch announces its changes through the existing SQL channel. A failed or interrupted batch rolls back its rows, checkpoint and recorded changes while earlier commits remain. Call the helper again to reload the stored checkpoint and resume. A completed rerun processes zero rows. Callback failures and native SQL errors stay typed; invalid batch sizes fail with `SchemaError`, and an enclosing transaction fails with `BackfillInsideTransaction` before processing. `batchSize` must be a positive safe integer.

The helper adds no ledger entries and does not change `migratePostgres`'s single transaction for pending numbered migrations. Keep checkpoint writes on the provided client and inside `saveProgress`. Choose a stable, uniquely ordered cursor that cannot skip remaining work. The application decides how concurrent inserts or edits relate to that cursor and owns any retry policy. Effects outside PostgreSQL cannot be rolled back with a batch.

### PostgreSQL migrations: one discovered folder

Migrations live in a `migrations` folder beside the code that registers them: an application's in `src/server/migrations/`, a feature module's in `src/modules/<name>/server/migrations/`. Name each file with a four-digit zero-padded sequential number, an underscore and a snake_case name, such as `0007_add_note_tags.ts`. Every migration is a TypeScript file that exports its SQL Effect as the default export:

```ts
import { Effect } from "effect";
import { SqlClient } from "effect/sql";

export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create table orders (name text primary key)`;
});
```

Run the discovered files from a module in `src/server/`:

```ts
import { NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import { loadMigrationsIn } from "@shivaedev/sql/loadMigrationsIn.ts";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";

const migrateOrders = migratePostgres({
	table: "app_migrations",
	lockTimeout: "5 seconds",
	loader: loadMigrationsIn(import.meta.dirname).pipe(Effect.provide(NodeServices.layer)),
});
```

`loadMigrationsIn(directory)` takes the folder that contains `migrations`, the same argument as `migrationsIn` from `@shivaedev/server/migrationsIn.ts`, and reads the `migrations` folder in it, here `src/server/migrations/`. It delegates discovery to Effect's `MigratorFileSystem.fromFileSystem` from `effect/sql/MigratorFileSystem` and requires native `FileSystem` and `Path` services. A directory without a `migrations` folder fails the run with native `MigrationError` (`kind: "Failed"`) whose message names the folder it looked for and asks for the folder that contains `migrations`, instead of applying nothing. An application hosted by `@shivaedev/server` does not call it directly: each module registration writes `migrations: migrationsIn(import.meta.dirname)`, which calls `loadMigrationsIn` with Node's file system provided. Keep the folder beside the server source when deploying it, or include it in your server build. Adding a migration means adding one file; there is no import list. The first run of `0001_create_orders.ts` returns `[[1, "create_orders"]]`; repeating it returns `[]`, and adding a higher numbered file applies the new work. Treat applied migrations as immutable.

A migration whose SQL holds several statements runs it with `sqlScript(text)` from `@shivaedev/sql/sqlScript.ts`. Effect's PostgreSQL driver sends each query through the extended protocol, which refuses more than one statement in a query, so `sql.unsafe` fails on such text with SQLSTATE 42601. `sqlScript` wraps the text in one `DO` block that `EXECUTE`s it, so the whole text reaches PostgreSQL's SQL parser as one statement on the migration's transaction connection:

```ts
import { sqlScript } from "@shivaedev/sql/sqlScript.ts";

export default sqlScript(`
create table roles (name text primary key);
insert into roles (name) values ('admin'), ('member');
`);
```

The statements apply together: if one fails, the run fails with native `MigrationError`, and the earlier statements and the ledger entry roll back with the batch. Quotes, dollar quotes and statements that return rows, such as a bare `select`, run unchanged. The text cannot hold statements that PostgreSQL refuses inside a function or a transaction, such as `COMMIT`, `VACUUM` or `CREATE INDEX CONCURRENTLY`, and cannot hold psql meta-commands or `COPY ... FROM STDIN`; keep nontransactional DDL in schema components.

A migration whose SQL lives in a `.sql` file stays a `.ts` migration that reads the file and runs its text with `sqlScript`. A migration body needs native `FileSystem` for that, so it provides it itself:

```ts
import { NodeServices } from "@effect/platform-node";
import { Effect, FileSystem } from "effect";
import { sqlScript } from "@shivaedev/sql/sqlScript.ts";

export default Effect.gen(function* () {
	const fs = yield* FileSystem.FileSystem;
	yield* sqlScript(yield* fs.readFileString(import.meta.filename.replace(/\.ts$/u, ".sql")));
}).pipe(Effect.provide(NodeServices.layer));
```

`loadMigrationsIn` runs only the TypeScript files, so a `.sql` file in the folder, such as `0008_seed_roles.sql` beside `0008_seed_roles.ts`, runs only when a migration reads it. Two TypeScript migrations with the same number, such as `0001_create_labels.ts` beside `0001_seed_labels.ts`, fail the run with native `MigrationError` (`kind: "Duplicates"`) before any migration runs; its message names both files and asks for a number of their own.

Use sequential numbers, not timestamps. Effect's Migrator skips any migration whose ID is not greater than the latest applied ID. A timestamped migration from a branch that merges late could therefore be silently skipped by native Migrator on an already-migrated database. Two branches that choose the same sequential number instead fail loudly with Effect's duplicate-ID `MigrationError` (`kind: "Duplicates"`), forcing the second branch to renumber and re-check. This package also rejects gaps below the latest applied ID, as described below.

`migration.ts` exports `MIGRATIONS_FOLDER` and `MIGRATION_FILE_PATTERN` so discovery, template packaging and repository quality configuration share the folder name and filename convention.

`migratePostgres` rejects loaded migration IDs at or below the latest applied ID that are missing from the ledger with a typed native `MigrationError` (`kind: "BadState"`) naming those IDs. It also rejects a loaded ID recorded under a different name, matching readiness's ID and name checks. Both checks run before any new migration body, schema component or release publication. Later ledger entries absent from the loader are allowed for older releases.

`migratePostgres` discovers migrations, then takes an advisory lock before creating the ledger and running native Migrator. Runs with only numbered migrations use a transaction lock and work with a one-connection pool. Runs with schema components or a `release` use a session lock that stays held through the ledger transaction, all schema components and release publication, and releases on completion, failure or interruption. Both lock modes coordinate on the same ledger key. Concurrent runners on a fresh or existing ledger wait, then see the committed ledger and avoid repeating migrations; their schema components never overlap. Every runner of that ledger must use this helper and the same ledger name. The session lock reserves one pool connection while migration and component SQL use other connections: allow at least two connections for an active runner with components or a release, plus room for waiting runners and other work. Those runs require a direct PostgreSQL connection or session pooling. The required `lockTimeout` bounds acquisition of the advisory lock and lock waits in the ledger transaction; `Duration.infinity` disables those lock timeouts. Choose deployment and execution timeouts in the application.

A failed batch rolls back its DDL, data and ledger entries, retaining previously committed migrations. A failed first batch also rolls back the bootstrapped ledger. A lock timeout fails with typed `SqlError` and reason `LockTimeoutError`; a migration-body SQL failure is a typed native `MigrationError`. Inspect startup completion with `Effect.exit` when both typed failures and defects matter. Keep nontransactional DDL in schema components; external side effects, crash recovery and deployment compatibility need their own migration policy.

Schema components describe storage owned by another engine alongside the numbered `loader`: pass `components: [{ name, apply, pending }]` to `migratePostgres` and `assertPostgresMigrations`. `apply` runs after the ledger transaction commits, outside that transaction, on every migration invocation; it must support repeated execution. `pending` returns a description when work remains and `undefined` when current. Components are never recorded as numbered ledger entries. Component failures reach callers unchanged, including their original tags and causes, and are logged with the component name; their failure leaves the application ledger committed. Migration and readiness functions infer component error types. An explicitly annotated `PostgresMigrationOptions<R, E>` uses its second parameter for those errors; omitting it describes components that cannot fail.

For processes whose deployment owns migration execution, call `assertPostgresMigrations({ loader, table?, components? })` from `@shivaedev/sql/assertPostgresMigrations.ts` before starting services. It checks the native loader’s required IDs and names against the ledger without running migration bodies or creating a ledger. A missing ledger, pending migration or mismatched name fails with native `MigrationError` (`kind: "BadState"`); database failures stay typed `SqlError`. Later ledger entries are allowed so an older application version can start during a rolling deployment. Pending ledger IDs and component names and details appear together in the error. This checks recorded migrations and component readouts, not physical schema drift.

For a structured readiness readout, use `pendingPostgresMigrations({ loader, table?, components? })` from `@shivaedev/sql/pendingPostgresMigrations.ts`. It returns `{ migrations: [{ id, name }], components: [{ name, detail }] }` for pending work, with both arrays empty when current. It reads the same ledger and component checks as `assertPostgresMigrations` without running migrations. Malformed ledger and release rows fail with `SchemaError`.

Pass an optional `release` string to `migratePostgres` to record the owning release after all ledger migrations and schema components succeed. A failed component publishes no release and preserves any existing marker. PostgreSQL timestamps each invocation before discovery and locking, and the marker accepts only a strictly newer timestamp, so an older invocation finishing later cannot replace a newer release. Release labels are opaque strings; they are not sorted. To deploy an earlier release again, start a new invocation. The final `postgresRelease(release, table?)` schema component owns a one-row `<ledger>_release` table with typed `release` and UTC `recorded_at timestamptz` columns, plus a `<ledger>_workers` table with typed process identity, release and UTC heartbeat columns. `readPostgresRelease(table?)` from `postgresRelease.ts` returns the recorded release and `recordedAt` Date of the invocation's start, or `undefined` for a missing marker. A standalone `postgresRelease` component timestamps the start of its `apply` effect. `pendingPostgresMigrations({ loader, release, table? })` reports a missing or different release as a pending component. Without `release`, migration and readiness calls neither write nor read these tables.

`WorkerRelease` is imported from `@shivaedev/sql/worker-release/service.ts`. Its Layer owns the active flag, registrations and lock; `register(control)` keeps a worker control registered until the caller’s scope closes, `awaitRegistration()` completes once a first control has registered, and `setActive(active)` serializes activation and draining with registration. Both operations are traced. `makeWorkerRelease()` from `@shivaedev/sql/makeWorkerRelease.ts` builds a fresh gate through that Layer in the caller’s scope and returns `{ service, setActive }`.

`appDatabase` from `@shivaedev/server/appDatabase.ts` supplies the optional `WorkerRelease` Context service whenever its migrations name a release, in every migration mode. In `"wait"` startup waits for that marker within `waitTimeout`, and in `"migrate"` the host records it; checks then run every `pollInterval`. A process claims a row only after a worker control registers, and only when its release owns the marker and no live row of another release remains, so a host without workers never holds back another release's takeover. It claims at once when the first control registers, without waiting for the next check, and writes heartbeats only while it holds the row. When that first check finds another release, or none, recorded, it logs `Workers wait for database release <release> to be recorded` once at warning level, annotated with `recordedRelease`, so a release that the migration step never recorded does not hold workers back without a word. Heartbeats continue every poll while jobs drain. Completed drain and clean shutdown remove the row. Rows older than five polling intervals count as gone, bounding takeover after a crash (five seconds at the default one-second poll). Reserve SQL pool capacity for heartbeats alongside active jobs and the change listener. Release equality decides ownership, so a new migration invocation publishing an earlier release resumes that release's worker. `@shivaedev/jobs` reads the service automatically; applications do not connect a signal themselves.

### PostgreSQL delivery between processes

`postgresChanges` from `@shivaedev/sql/postgresChanges.ts` returns a scoped Layer for the `transact` channel. The Layer supplies the change listener’s SQL client, listener connection and resync service internally, so consumers provide this one Layer. Provide it to every process that writes, including job workers. Every server uses the same database and channel, its own native PostgreSQL client and its own Reactivity service. Create the server's `makeLiveServer` with that same Reactivity service and supply its `resync` Effect and its `synced` function to the binding.

Direct users of `listenForChanges` from `@shivaedev/sql/listenForChanges.ts` pass only channel and timing settings and provide `SqlClient`, `Reactivity`, `PostgresChangeListener` from `@shivaedev/sql/PostgresChangeListener.ts`, `PostgresChangeResync` from `@shivaedev/sql/PostgresChangeResync.ts` and `PostgresChangeSync` from `@shivaedev/sql/PostgresChangeSync.ts` through the environment.

```ts
const delivery = postgresChanges({
	channel: "application_changes",
	client: pg,
	resync: hints.resync,
	synced: hints.synced,
});
```

`pg` is the application's `@effect/sql-pg` client; the binding accepts its native SQL and `listen` methods without creating another pool. Optional `listenerClient` supplies a different native client for LISTEN; the application client still owns write notifications and heartbeat publication. Both clients must reach the same database. LISTEN requires a direct or session-mode connection. With one shared client, reserve one session connection for LISTEN and another for writes and heartbeats; use a pool client with at least two connections. With separate clients, the listener needs one connection of its own. Compose `delivery` into the Layer that provides feature services using `transact`, alongside the existing SQL and Reactivity services. The [reference server](https://github.com/ShivaeDev/platform/blob/main/packages/react/src/test-support/postgres-example/server.ts) shows the complete composition. The binding sends `select pg_notify(...)` through the writing transaction's `SqlClient`, so a rollback wakes no process. Its transaction sink leaves delivery to the listener, including in the writing process. Unframed `invalidateOnCommit` calls retain local invalidation; cross-process writes must use `transact`.

The Layer also provides `CommandPublication` from `@shivaedev/changes/commandPublication.ts`. Call `publish(keys)` after a command's write commits to announce its declared keys through the bound client. An enclosing `transact` delays these keys until its outer commit and discards them on rollback. `publish(keys, sync)` sends the command's sync token on the same channel behind those keys: in the keys' own notification transaction, in a notification of its own when there are no keys, and after the outer commit inside an enclosing `transact`, which sends nothing when it rolls back. Every listening process hands the token to its `synced` function in the order the channel delivered it, and ignores a payload that names no valid client and number. Publication failures use the typed `CommandPublicationError`; `recover` resynchronizes local streams and broadcasts Resync through PostgreSQL. Recovery failures use the same typed error, so the command boundary can log a delivery gap while preserving the committed result.

`PostgresChangesOptions` takes `channel`, `client`, `resync`, `synced`, optional `listenerClient` and `connectionSetting` (a diagnostic label, default `"client"`), and optional `heartbeatInterval`, `heartbeatTimeout` and `retryDelay` Effect durations. The defaults are 5 seconds, 10 seconds and 1 second. Acquisition waits for LISTEN and then a heartbeat received through it, each within `heartbeatTimeout`. A deadline without a heartbeat fails startup with `PostgresListenerError` from `@shivaedev/sql/PostgresListenerError.ts`, whose `connectionSetting` and message identify the connection to fix. Native SQL failures still fail startup with `SqlError`. Listener cleanup runs in a parallel sub-scope bounded by `heartbeatTimeout`, so stalled listener cleanup cannot delay scope shutdown. `resync` is an infallible `Effect.Effect<number>` returning the number of open live streams it marked for reconciliation. `makeLiveServer.resync` provides this count and stops counting a stream when its scope closes. `synced` is an infallible `(token: SyncToken) => Effect.Effect<void>` that receives each sync token the listener read; `makeLiveServer.synced` passes it to the streams of the client it names. Direct bindings with another stream owner must return that owner's count. Provide the Layer for the process lifetime so scope release closes the listener.

NOTIFY is a wake-up signal, not a durable log. Transaction payloads contain only string or finite-number invalidation keys, with no row values. PostgreSQL requires each payload to be smaller than 8,000 bytes in the default configuration. The binding splits JSON arrays by their UTF-8 byte length; one key that cannot fit, or a nonserializable key type, fails with `SqlError` before commit and rolls back the write. Heartbeats use a separate control payload on the same channel. Applications choose a channel shared only by their cooperating processes. LISTEN requires a session connection; PgBouncer transaction pooling needs another delivery adapter. Missed notifications are reconciled by querying again on resync, with no replay guarantee.

### API

Import the module that defines the name; there is no root entry.

- `@shivaedev/sql/clientOptions.ts`: `clientOptions(options, { snakeCase? })`, `SqlNameTransforms` — Add default native name transforms to driver or app host options; opt out with `snakeCase: false`.
- `@shivaedev/sql/inValues.ts`: `inValues(column, values)` — Native list predicate with match-nothing semantics for an empty list; requires `SqlClient`.
- `@shivaedev/sql/readSql.ts`: `` readSql`...` ``, `MultiColumnKeyParameter` — Raw SQL read that binds each interpolated bucket or row key's value and records the key for a live query before sending; refuses tuple bucket and composite row keys, failing with `MultiColumnKeyParameter` only when an interpolated key's type may hide one; requires `SqlClient`.
- `@shivaedev/sql/keysetPage.ts`: `keysetPage(options)`, `KeysetOrder`, `KeysetPageQuery`, `KeysetPage` — Native seek and order fragments with a required unique tie-breaker, validated page size and one-row lookahead; predicates, result schemas and cursor formats stay with the caller.
- `@shivaedev/sql/int8.ts`: `int8(field)` — PostgreSQL bigint storage codec using the supplied field schema.
- `@shivaedev/sql/int4Array.ts`: `int4Array(field)` — PostgreSQL integer-array storage codec, including typed empty arrays.
- `@shivaedev/sql/jsonb.ts`: `jsonb(schema)` — PostgreSQL `jsonb` storage codec using the supplied value schema.
- `@shivaedev/sql/json.ts`: `json(schema)` — PostgreSQL `json` storage codec using the supplied value schema; keeps object key order as written.
- `@shivaedev/sql/compositeRecordKey.ts`: `compositeRecordKey(model, { tableName, idColumn }, value)` — Encodes decoded composite key fields into the published record key.
- `@shivaedev/sql/defineRepository.ts`: `defineRepository({ id, initialize })` — Native Context service and `.layer` for a shared repository shape; the initializer's dependencies, errors and scoped resources belong to its Layer.
- `@shivaedev/sql/repository.ts`: `makeRepository(model, options)` — `collection` (required for bucket models, and it names the table) or `tableName`, scalar or composite `idColumn` (defaults to `"id"` when the model has that field), `spanPrefix` (defaults to the table name), optional `versionColumn`, `conflictColumns` and `conflictWhere`; requires native `SqlClient`.
- `@shivaedev/sql/makeOrderedChildren.ts`: `makeOrderedChildren(model, options)` — `tableName`, `parentColumn`, `parentTable` and `positionColumn`, `idColumn` (defaults to `"id"` when the model has that field), `parentIdColumn` (defaults to `"id"`), `spanPrefix` (defaults to the table name) and optional `versionColumn`; returns `append`, `move` and `reorder` and requires native `SqlClient`.
- `@shivaedev/sql/RepositoryModels.ts`: `RepositoryModels`, `RepositoryModel`, `OwnedModel`, `ModelOwner` — Reference that `makeRepository` and `makeOrderedChildren` call with `{ model, table, owner }` while they are built, and whose `owned` reads back the models with an owner field; the application host provides it to mask the model's sensitive fields in every diagnostic and to collect the owned models, and its default records nothing and reads back none.
- `@shivaedev/sql/RepositoryModels.ts`: `collectRepositoryModels` — Layer providing `RepositoryModels` that collects owned models, keyed by model and table, for `owned`.
- `@shivaedev/sql/repository.ts`: `OptimisticConcurrencyError` — Typed stale or missing-row failure for versioned writes, with `tableName`, `id`, `expectedVersion`, `reason: "missing" | "stale"`.
- `@shivaedev/sql/allRows.ts`: `allRows` — Filter for `delete` and `deleteBatched` that removes every row; both refuse a filter without a defined entry.
- `@shivaedev/sql/tupleIn.ts`: `tupleIn(model, fields, tuples, types)` — Filter entry matching two or more fields together against a list of tuples, for `where` in reads and unversioned deletes.
- `@shivaedev/sql/upsertResult.ts`: `UpsertRow` — The `{ row, inserted }` result of an unconditional upsert.
- `@shivaedev/sql/conditionalUpsert.ts`: `UpsertFilter`, `UpsertResult` — The `updateWhere` filter shape and the tagged `Inserted`, `Updated` or `Unchanged` result of a conditional upsert.
- `@shivaedev/sql/mapSqlError.ts`: `mapSqlError({ constraints, fallback })` — Mapper from named constraint violations to application errors, with a fallback for every other `SqlError`.
- `@shivaedev/sql/transact.ts`: `transact(effect, options?)` or `effect.pipe(transact(options?))` — Optional `onSqlError` mapper; without it `SqlError` stays in the error channel; requires `SqlClient` and `Reactivity`.
- `@shivaedev/sql/transact.ts`: `invalidateOnCommit(keys, options?)` — Records keys for its client, or invalidates immediately outside a transaction.
- `@shivaedev/sql/advisoryXactLock.ts`: `advisoryXactLock(key)`, `AdvisoryLockOutsideTransaction` — PostgreSQL transaction lock on a bigint or string hashed with `hashtextextended(key, 0)`; requires an active transaction on the current `SqlClient`.
- `@shivaedev/sql/migration.ts`: `MIGRATIONS_FOLDER`, `MIGRATION_FILE_PATTERN` — Migration folder name and four-digit sequential snake_case filename pattern for `.ts` migrations and the `.sql` files they read.
- `@shivaedev/sql/loadMigrationsIn.ts`: `loadMigrationsIn(directory)` — Discover migrations in the `migrations` folder in `directory`, the folder that contains `migrations`, with native `FileSystem` and `Path`; only `.ts` files run, and a `.sql` file runs when a migration reads it through `sqlScript`.
- `@shivaedev/sql/sqlScript.ts`: `sqlScript(text)` — Run SQL text with several statements as one statement through a `DO` block; requires `SqlClient`.
- `@shivaedev/sql/migrations.ts`: `migratePostgres(options)` — Native loader, required `lockTimeout`, optional `components`, `release` and ledger `table`, default `effect_sql_migrations`.
- `@shivaedev/sql/backfillPostgres.ts`: `backfillPostgres({ batchSize, lock, loadProgress, select, process, saveProgress })` — Bounded transactions with application-owned checkpoints; returns the rows processed in this invocation. `BackfillInsideTransaction` rejects an enclosing transaction.
- `@shivaedev/sql/assertPostgresMigrations.ts`: `assertPostgresMigrations({ loader, table?, components? })` — Read-only readiness check of required migration IDs and names in the native ledger and registered schema components.
- `@shivaedev/sql/pendingPostgresMigrations.ts`: `pendingPostgresMigrations({ loader, table?, components? })` — Pending ledger migrations as ID and name, and pending schema components as name and detail.
- `@shivaedev/sql/postgresRelease.ts`: `postgresRelease(release, table?)`, `readPostgresRelease(table?)` — Release marker schema component and its reader.
- `@shivaedev/sql/postgresChanges.ts`: `postgresChanges(options)` — Scoped PostgreSQL LISTEN/NOTIFY Layer for commit-bound invalidation.
- `@shivaedev/sql/repositoryCollection.ts`: `BucketRegistrationError` — Repository build defect naming the table, collection and bucket field names and invalid tuple columns.
- `@shivaedev/sql/repositoryCollection.ts`: `ServerOnlyKeyError` — Repository build defect naming the server-only fields used as an ID column, bucket or tuple bucket column.
- `@shivaedev/sql/repositoryCollection.ts`: `EncryptedKeyError` — Repository build defect naming the encrypted fields used as an ID column, bucket, tuple bucket column or conflict column.
- `@shivaedev/sql/repositoryCollection.ts`: `OwnerFieldError` — Repository build defect naming the table and the fields when a model marks two owner fields or a server-only or encrypted owner field.
- `@shivaedev/sql/owner.ts`: `owner(schema)` — Annotation marking the one field that holds the owning person's user id, reported with the table and owner column through `RepositoryModels`.
- `@shivaedev/sql/serverOnly.ts`: `serverOnly(schema)` — Model field stored as the plain value, read as `Redacted`, absent from JSON variants, and refused by every encode of the select variant.
- `@shivaedev/sql/encrypted.ts`: `encrypted(schema)` — PostgreSQL `bytea` model field sealed with XChaCha20-Poly1305 before it is written, read as `Redacted`, absent from JSON variants, refused by every encode of the select variant and by every filter.
- `@shivaedev/sql/ColumnKey.ts`: `ColumnKey`, `ColumnKey.fromConfig`, `ColumnKeyError`, `COLUMN_KEY_CONFIG` — The service holding the loading of the key that seals encrypted fields; `fromConfig` reads `COLUMN_ENCRYPTION_KEY` once, when a repository of a model with an encrypted field is built, and dies with `ColumnKeyError` naming it when it is missing or malformed.
- `@shivaedev/sql/changes.ts`: `changes(covers)`, `ChangeDeclaration` — Declares a raw writer's table, record and bucket keys once, with a `record(options?)` action.
- `@shivaedev/test-kits/sql/testing.ts`: `withChangeCoverage(body, { covers })`, `expectPublished(keys)`, `UnannouncedWrites`, `PublishedKeysMismatch` — Test assertions that every write announced its keys and that the expected keys were published.

### Install and database setup

```sh
pnpm add @shivaedev/sql effect @effect/sql-pg
```

`effect` is a peer. Install the native driver your application uses; this command chooses PostgreSQL. Provide its layer, and provide native Reactivity when using `transact` or `invalidateOnCommit`:

```ts
import * as PgClient from "@effect/sql-pg/PgClient";
import { Layer, Redacted } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";

const database = Layer.merge(PgClient.layer(clientOptions({ url: Redacted.make("postgresql://localhost/example") })), Reactivity.layer);

const save = saveInvoiceLine({
	id: 1,
	name: "Consulting",
	amount: 52,
	note: null,
}).pipe(Effect.provide(database));
```

The application's startup runs migrations and keeps its database scope alive for the services that use it. The example assumes the table and row exist. Models describe expected data; they do not create tables or establish authorization policy.

### Errors and storage limits

Query decoding and invalid limits can fail with `SchemaError`; SQL statement failures remain `SqlError`. `findById` adds `NoSuchElementError` for a missing row. Unversioned `update` defects if it returns no row unless called with `{ onMissing: "fail" }`, which keeps `NoSuchElementError` in the error channel. Versioned updates and deletes instead fail with typed `OptimisticConcurrencyError` when their ID and expected version match no row. A failed `COMMIT` is a typed `SqlError` like any other statement failure.

Building a repository whose model and options disagree dies with `BucketRegistrationError`, `ServerOnlyKeyError`, `EncryptedKeyError` or `OwnerFieldError` from `@shivaedev/sql/repositoryCollection.ts`, so `makeRepository` and `makeOrderedChildren` keep them out of the error channel. They describe a bug in the application's model, which no caller can act on, so an operation that builds its repository as it runs declares none of them, and the defect reaches logs and error reports with its message. A model with an encrypted field dies the same way with `ColumnKeyError` from `@shivaedev/sql/ColumnKey.ts` when the column key is missing or malformed.

Map named constraints at the operation that understands them. `mapSqlError` returns a mapper for `transact`'s `onSqlError` or `Effect.mapError` on an Effect whose error is `SqlError`:

```ts
import { mapSqlError } from "@shivaedev/sql/mapSqlError.ts";
import { transact } from "@shivaedev/sql/transact.ts";

const onSqlError = mapSqlError({
	constraints: {
		"invoice_line_name_key": () => new NameTaken(),
		"invoice_line_invoice_fkey": () => new InvoiceMissing(),
		"invoice_line_amount_check": () => new InvalidAmount(),
	},
	fallback: (error) => new StorageUnavailable({ reason: error.message }),
});

const insertNamedLine = lines.insert({ amount: 52, name: "Consulting", note: null }).pipe(transact({ onSqlError }));
```

The mapper handles named unique violations and PostgreSQL foreign-key and check violations. Every other `SqlError`, including unknown constraints, goes to `fallback`. A constraint name longer than PostgreSQL's 63-byte identifier limit matches the clipped name PostgreSQL stores and reports. Each callback receives the original error. The inferred error type contains exactly the mapped errors and the fallback; `transact` also preserves other typed failures from the operation. Constraint names belong to the application's migration; error types and presentation belong to the application.

Recover outside `transact` so earlier writes roll back before handling a mapped domain error. A losing unique-key insert can then catch `NameTaken` and read the winner's row without a private transaction error. See the [constraint-failures guide](https://github.com/ShivaeDev/platform/blob/main/docs/framework/constraint-errors.md).

For the native PostgreSQL driver's default representations, use precise numeric strings with `Schema.BigDecimalFromString`, `int8` values with `int8(Schema.BigInt)`, `date` values as `YYYY-MM-DD` strings with `Schema.String`, instants with `Schema.Date`, nullable text and generated values. A persisted value that violates its schema fails decoding; a write and read inside the enclosing transaction roll back together when that failure escapes.

A `json` or `jsonb` column takes the `json` or `jsonb` storage codec around its value schema, as the [model declaration](#1-once-per-model-fields-and-writable-variants) shows. Prefer structured data's own columns, or its own table when it repeats, where PostgreSQL constraints should describe it as well as the model.

`timestamptz` preserves an instant at millisecond precision; `timestamp without time zone` holds UTC wall time, whatever the Node process time zone. A model cannot recover microseconds the driver has discarded. See [PostgreSQL codec cases and limits](https://github.com/ShivaeDev/platform/blob/main/docs/framework/postgres-codecs.md) before choosing a storage representation.

The package's PostgreSQL tests use a disposable database through `PLATFORM_SQL_TEST_DATABASE_URL`. Without the URL they use `platform_test_sql` on the local PostgreSQL server; under `CI`, collection fails at the shared gate.

The sql story kit exposes `withChangeCoverage` and `expectPublished`, also exported from `@shivaedev/test-kits/sql/testing.ts`. `withChangeCoverage(body, { covers })` checks PostgreSQL transaction write counters before commit and requires every declared record and bucket key to be recorded. Repository writes supply these declarations automatically. Raw writers can pass the declaration returned by `changes` directly to `withChangeCoverage` and record it through `record()`; a table key alone covers nothing. Local recordings satisfy coverage too. Missing announcements fail with `UnannouncedWrites` and roll back the transaction.

```ts
const changed = changes({
  notes: [notes.item(id), notes.bucket.listId(oldList), notes.bucket.listId(newList), notes.bucket.owner(owner)],
});

yield* withChangeCoverage(
  Effect.gen(function* () {
    yield* sql`update notes set "listId" = ${newList} where id = ${id}`;
    yield* changed.record();
  }),
  changed,
);
```

The coverage check verifies the declarations, not the contents of arbitrary SQL. Raw writers must declare every affected record and bucket, including unchanged buckets. Transaction statistics retain writes from rolled-back savepoints, so those writes still need declarations during a coverage check.

`body.pipe(expectPublished(keys))` accepts an array or a function of the successful body result and compares the distinct published keys, regardless of order, and preserves the body's result. Put it outside the committing transaction. It observes the existing change channel and leaves delivery intact; recorded keys from rolled-back writes do not count. A mismatch fails with `PublishedKeysMismatch`, whose `expected`, `actual` and message show both key sets. The assertion happens after the body, so a mismatch does not roll back a committed write. For generated ids, derive keys after the write:

```ts
const note = yield* repository.insert(draft).pipe(
	expectPublished((row: Note) => invalidationKeys([notes.item(row.id), notes.bucket.listId(row.listId), notes.bucket.owner(row.owner)])),
);
```

See [automatic change delivery](https://github.com/ShivaeDev/platform/blob/main/docs/framework/changes.md) for host defaults and coverage limits.
