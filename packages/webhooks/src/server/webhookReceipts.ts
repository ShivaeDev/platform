import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";
import { pendingPostgresMigrations } from "@shivaedev/sql/pendingPostgresMigrations.ts";
import type { SchemaComponent } from "@shivaedev/sql/SchemaComponent.ts";
import { tableExists } from "@shivaedev/sql/tableExists.ts";
import { receiptMigrations } from "#server/receiptMigrations.ts";
import { inReceiptsSchema } from "#server/WebhookReceiptsSchema.ts";

export interface WebhookReceiptsOptions {
	readonly schema?: string | undefined;
}

export function webhookReceipts({ schema }: WebhookReceiptsOptions = {}): SchemaComponent {
	const migrations = receiptMigrations(schema);
	return {
		apply: Effect.gen(function* () {
			if (schema !== undefined) {
				const sql = yield* SqlClient.SqlClient;
				yield* sql`create schema if not exists ${sql(schema)}`;
			}
			yield* migratePostgres(migrations);
		}),
		name: "webhook-receipts",
		pending: Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			const table = inReceiptsSchema(schema, "webhook_receipts");
			if (!(yield* tableExists(sql`${sql(table)}`))) {
				return `${table} is missing`;
			}
			const { migrations: pending } = yield* pendingPostgresMigrations(migrations);
			return pending.length === 0 ? undefined : `pending receipt migrations: ${pending.map(({ name }) => name).join(", ")}`;
		}),
	};
}
