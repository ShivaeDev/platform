import { BigDecimal, Effect } from "effect";
import { SqlClient } from "effect/sql";
import { vi } from "vitest";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { makeRepository } from "#repository.ts";
import { Payment, payment, Sample } from "#test/codecModels.ts";
import { onPostgres } from "#test/engines.ts";
import { ownTable, uniqueTable } from "#test/writeTables.ts";

type PaymentInput = typeof Payment.insert.Type;

const codecEngine = Effect.fnUntraced(function* () {
	const sql = yield* SqlClient.SqlClient;
	const tables = { payments: uniqueTable("codec_payments"), samples: uniqueTable("codec_samples") };
	yield* ownTable(
		sql,
		tables.payments,
		sql`id integer generated always as identity primary key, amount numeric(36, 12) not null, sequence int8 not null,
			due_on date not null, settled_at timestamptz not null, local_time timestamp without time zone not null, note text,
			created_at timestamptz not null default current_timestamp`,
	);
	yield* ownTable(sql, tables.samples, sql`id integer primary key, values int4[] not null`);
	return {
		payments: yield* makeRepository(Payment, { idColumn: "id", spanPrefix: "Payment", tableName: tables.payments }),
		samples: yield* makeRepository(Sample, { idColumn: "id", spanPrefix: "Sample", tableName: tables.samples }),
		sql,
		tables,
	};
});

type CodecEngine = Effect.Success<ReturnType<typeof codecEngine>>;

function codecVerbs({ payments, samples, sql, tables }: CodecEngine, tell: (line: string) => void) {
	return {
		insertPayment: (changes: Partial<PaymentInput>) =>
			Effect.suspend(() => {
				tell("a payment is inserted");
				return Effect.asVoid(payments.insert({ ...payment, ...changes }));
			}),
		insertSamples: (rows: ReadonlyArray<{ readonly id: number; readonly values: readonly number[] }>) =>
			Effect.suspend(() => {
				tell(`samples are inserted with ${rows.map(({ values }) => `[${values.join(", ")}]`).join(" and ")}`);
				return Effect.asVoid(samples.insertMany(rows));
			}),
		payment: () =>
			Effect.map(payments.findById(1), (row) => ({
				amount: BigDecimal.format(row.amount),
				createdAt: row.created_at instanceof Date ? "a database-generated date" : row.created_at,
				dueOn: row.due_on,
				localTime: row.local_time.toISOString(),
				note: row.note,
				sequence: row.sequence,
				settledAt: row.settled_at.toISOString(),
			})),
		samples: () =>
			Effect.map(samples.findMany({ orderBy: { direction: "asc", field: "id" } }), (rows) => rows.map(({ id, values }) => ({ id, values }))),
		storedLocalTime: () =>
			Effect.map(sql<{ readonly text: string }>`select local_time::text as text from ${sql(tables.payments)}`, ([row]) => row?.text),
	};
}

export const codecs = storyKit({
	...onPostgres,
	create: codecEngine,
	name: "PostgreSQL codecs",
	stages: ["process"],
	verbs: (engine, story) => codecVerbs(engine, story.tell),
});

export function inTimezone(zone: string) {
	return codecs.trait("process", `the Node process runs in the ${zone} time zone`, function* () {
		vi.stubEnv("TZ", zone);
		yield* Effect.addFinalizer(() => Effect.sync(() => vi.unstubAllEnvs()));
	});
}
