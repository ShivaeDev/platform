import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";
import { pendingPostgresMigrations } from "@shivaedev/sql/pendingPostgresMigrations.ts";
import type { SchemaComponent } from "@shivaedev/sql/SchemaComponent.ts";
import { receiptMigrations } from "#server/receiptMigrations.ts";
import { receiptsTable, WebhookReceiptsSchema } from "#server/WebhookReceiptsSchema.ts";

export function webhookReceipts(): SchemaComponent {
	return {
		apply: Effect.gen(function* () {
			const schema = yield* WebhookReceiptsSchema;
			if (schema !== undefined) {
				const sql = yield* SqlClient.SqlClient;
				yield* sql`create schema if not exists ${sql(schema)}`;
			}
			yield* migratePostgres(receiptMigrations(schema));
		}),
		name: "webhook-receipts",
		pending: Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			const table = yield* receiptsTable;
			const identifier = sql`${sql(table)}`.compile()[0];
			const [row] = yield* sql`select to_regclass(${identifier})::text as name`.withoutTransform.pipe(
				Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Schema.Struct({ name: Schema.NullOr(Schema.String) })))),
			);
			if (row === undefined || row.name === null) {
				return `${table} is missing`;
			}
			const { migrations: pending } = yield* pendingPostgresMigrations(receiptMigrations(yield* WebhookReceiptsSchema));
			return pending.length === 0 ? undefined : `pending receipt migrations: ${pending.map(({ name }) => name).join(", ")}`;
		}),
	};
}
