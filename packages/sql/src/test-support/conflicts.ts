import { Effect, Option, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { makeRepository } from "#repository.ts";
import { Account, KeyPrefix, Reading } from "#test/conflictModels.ts";
import { onPostgres } from "#test/engines.ts";
import { attempt, endingOf } from "#test/outcome.ts";
import { ownTable, uniqueTable } from "#test/writeTables.ts";

const KEY_PREFIX = "prefix:";

interface AccountInput {
	readonly amount: number;
	readonly email: string;
	readonly origin: string;
}

const conflictEngine = Effect.fnUntraced(function* () {
	const sql = yield* SqlClient.SqlClient;
	const tables = { accounts: uniqueTable("conflict_accounts"), readings: uniqueTable("conflict_readings") };
	yield* ownTable(
		sql,
		tables.accounts,
		sql`id integer generated always as identity primary key, "externalKey" text not null unique, email text not null unique,
			amount text not null, origin text not null, "createdAt" timestamptz not null default now()`,
	);
	yield* ownTable(
		sql,
		tables.readings,
		sql`source text not null, sequence text not null, amount text not null, label text not null, primary key (source, sequence)`,
	);
	return {
		accounts: yield* makeRepository(Account, { conflictColumns: ["externalKey"], idColumn: "id", tableName: tables.accounts }),
		readings: yield* makeRepository(Reading, {
			conflictColumns: ["source", "sequence"],
			idColumn: ["source", "sequence"],
			tableName: tables.readings,
		}),
		sql,
		tables,
	};
});

type ConflictEngine = Effect.Success<ReturnType<typeof conflictEngine>>;

function printedAccount({ amount, email, externalKey, id, origin }: Account) {
	return { amount, email, externalKey, id, origin };
}

function printedReading({ amount, label, sequence, source }: Reading) {
	return `${readingKey(source, sequence)}: ${amount} ${label}`;
}

function readingKey(source: string, sequence: number) {
	return `${source}/${sequence}`;
}

function printedOrIgnored<A, TPrinted>(print: (row: A) => TPrinted) {
	return (row: Option.Option<A>) => (Option.isSome(row) ? print(row.value) : "ignored");
}

function prefixed<A, E, R>(effect: Effect.Effect<A, E, R>) {
	return Effect.provideService(effect, KeyPrefix, KEY_PREFIX);
}

// The story feeds JSON that breaks the declared input types on purpose, to prove the engine rejects it at runtime.
const forged = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Any));

function conflictVerbs({ accounts, readings, sql, tables }: ConflictEngine, tell: (line: string) => void) {
	return {
		amountsUnderKey: (externalKey: string) =>
			prefixed(Effect.map(accounts.findMany({ select: ["amount"], where: { externalKey } }), (rows) => rows.map(({ amount }) => amount))),
		deleteReading: (source: string, sequence: number) =>
			Effect.suspend(() => {
				tell(`delete removes reading ${readingKey(source, sequence)}`);
				return endingOf(readings.delete({ sequence, source }));
			}),
		findReadingWithoutSequence: () =>
			Effect.suspend(() => {
				tell("findById looks up a reading by its source alone");
				return endingOf(readings.findById(forged('{"source":"meter"}')));
			}),
		insertAccountOrIgnore: (externalKey: string, input: AccountInput) =>
			Effect.suspend(() => {
				tell(`insertOrIgnore offers account ${externalKey} for ${input.email} with amount ${input.amount}`);
				return prefixed(attempt(Effect.map(accounts.insertOrIgnore({ ...input, externalKey }), printedOrIgnored(printedAccount))));
			}),
		insertReadingOrIgnore: (source: string, sequence: number, amount: number) =>
			Effect.suspend(() => {
				tell(`insertOrIgnore offers reading ${readingKey(source, sequence)} with amount ${amount}`);
				return attempt(Effect.map(readings.insertOrIgnore({ amount, label: "offered", sequence, source }), printedOrIgnored(printedReading)));
			}),
		reading: (source: string, sequence: number) => attempt(Effect.map(readings.findById({ sequence, source }), printedReading)),
		readings: () =>
			Effect.map(
				readings.findMany({
					orderBy: [
						{ direction: "asc", field: "source" },
						{ direction: "asc", field: "sequence" },
					],
				}),
				(rows) => rows.map(printedReading),
			),
		storedAccounts: (externalKey: string) =>
			sql`select amount, email, origin from ${sql(tables.accounts)} where "externalKey" = ${KEY_PREFIX + externalKey}`,
		updateReading: (source: string, sequence: number, amount: number) =>
			Effect.suspend(() => {
				tell(`update sets reading ${readingKey(source, sequence)} to amount ${amount}`);
				return endingOf(readings.update({ amount, label: "original", sequence, source }));
			}),
		upsertAccount: (externalKey: string, input: AccountInput) =>
			Effect.suspend(() => {
				tell(`upsert offers account ${externalKey} for ${input.email} with amount ${input.amount}, updating the amount`);
				return prefixed(
					attempt(
						Effect.map(accounts.upsert({ ...input, externalKey }, { updateColumns: ["amount"] }), ({ inserted, row }) => ({
							inserted,
							row: printedAccount(row),
						})),
					),
				);
			}),
		upsertReading: (source: string, sequence: number, amount: number, label: string) =>
			Effect.suspend(() => {
				tell(`upsert offers reading ${readingKey(source, sequence)} with amount ${amount} and label ${label}, updating the amount`);
				return attempt(
					Effect.map(
						readings.upsert({ amount, label, sequence, source }, { updateColumns: ["amount"] }),
						({ inserted, row }) => `${inserted ? "inserted" : "updated"} ${printedReading(row)}`,
					),
				);
			}),
	};
}

export const conflicts = storyKit({
	...onPostgres,
	create: conflictEngine,
	name: "PostgreSQL conflict writes",
	stages: ["rows"],
	verbs: (engine, story) => conflictVerbs(engine, story.tell),
});

export function accountExists(externalKey: string, input: AccountInput) {
	return conflicts.trait(
		"rows",
		`account ${externalKey} for ${input.email} with amount ${input.amount} from ${input.origin} exists, its key stored as ${KEY_PREFIX}${externalKey}`,
		({ accounts }) => Effect.provideService(accounts.insertVoid({ ...input, externalKey }), KeyPrefix, KEY_PREFIX),
	);
}

export function readingsExist(rows: readonly (readonly [string, number, number])[]) {
	const listed = rows.map(([source, sequence, amount]) => `${readingKey(source, sequence)} with amount ${amount}`).join(", ");
	return conflicts.trait("rows", `readings labelled original exist: ${listed}`, ({ readings }) =>
		Effect.forEach(rows, ([source, sequence, amount]) => readings.insertVoid({ amount, label: "original", sequence, source }), { discard: true }),
	);
}
