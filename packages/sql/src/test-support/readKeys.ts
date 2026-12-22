import { type Cause, Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import * as Statement from "effect/sql/Statement";
import { makeCapture } from "@shivaedev/changes/capture.ts";
import { isComposite } from "@shivaedev/changes/compositeKeys.ts";
import { type BucketKey, collection, compositeId, type ItemKey, type Key } from "@shivaedev/changes/keys.ts";
import { ReadRecorder } from "@shivaedev/changes/readRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type MultiColumnKeyParameter, readSql } from "#readSql.ts";
import { makeRepository } from "#repository.ts";
import type { FindManyFilter } from "#repositoryFilter.ts";
import { type BucketRow, bucketRows } from "#test/bucketRows.ts";
import { compositeLedger, LedgerEntry } from "#test/compositeLedger.ts";
import { type DiaryEntry, diaryEntries } from "#test/diaryEntries.ts";
import { onPostgres } from "#test/engines.ts";
import { setupOwnedRows } from "#test/setupOwnedRows.ts";
import type { OwnedRow } from "#test/versionModels.ts";
import { ChangeObserver } from "#transact.ts";

function numbered(count: number) {
	return Array.from({ length: count }, (_, index) => index + 1);
}

function keyWords(key: Key) {
	switch (key._tag) {
		case "List":
			return "the table";
		case "Item":
			return `record ${key.id}`;
		case "Bucket":
			return `${key.field} ${isComposite(key) ? key.value : JSON.stringify(key.value)}`;
	}
}

const ID_BEYOND_NUMBER = 9_007_199_254_740_993n;

const engine = Effect.gen(function* () {
	const ledger = yield* compositeLedger;
	return {
		buckets: yield* bucketRows,
		diary: yield* diaryEntries,
		ledger,
		numberedEntries: yield* makeRepository(LedgerEntry, { idColumn: "sequence", tableName: ledger.tableName }),
		owned: yield* setupOwnedRows,
		sql: yield* SqlClient.SqlClient,
	};
});

type Engine = Effect.Success<typeof engine>;

function twoPartWrites({ ledger, owned }: Engine) {
	const row = { id: 1, ownerId: 2 };
	return {
		"the cash entry is inserted": ledger.entries.insert({ account: "cash", amount: "7", sequence: ID_BEYOND_NUMBER }),
		"the owned row is deleted": owned.delete(row, 1),
		"the owned row is inserted": owned.insertVoid({ ...row, name: "Draft" }),
		"the owned row is updated": owned.updateVoid({ ...row, lockVersion: 0, name: "Final" }),
	} as const;
}

type TwoPartWrite = keyof ReturnType<typeof twoPartWrites>;

type Reading = Effect.Effect<void, SqlError | Schema.SchemaError | Cause.NoSuchElementError | MultiColumnKeyParameter>;

export type Read =
	| { readonly call: "findById"; readonly id: number }
	| { readonly call: "aggregate" | "count" | "findOne" | "select"; readonly where: FindManyFilter<typeof BucketRow> }
	| { readonly call: "findMany"; readonly where?: FindManyFilter<typeof BucketRow> }
	| { readonly call: "latestPerGroup"; readonly where: FindManyFilter<typeof BucketRow> }
	| { readonly call: "findDiaryEntries"; readonly where: FindManyFilter<typeof DiaryEntry> }
	| { readonly call: "findDiaryDays"; readonly owners: readonly string[]; readonly days: number }
	| { readonly call: "findDiaryOwners"; readonly owners: number }
	| { readonly call: "findCashEntry" }
	| { readonly call: "findEntryBySequence" }
	| { readonly call: "findOwnedRow"; readonly id: number; readonly ownerId: number }
	| { readonly call: "findOwnedRows"; readonly where: FindManyFilter<typeof OwnedRow> }
	| { readonly call: "readSql"; readonly id: number; readonly owner: string }
	| { readonly call: "readSqlBySlug"; readonly key: MultiColumnKey };

export type MultiColumnKey = "a tuple bucket key" | "a composite row key" | "a composite row key from a string id";

const drafts = collection("drafts", Schema.String, {}, { ownerSlug: ["owner", "slug"] });
// Typed as plain keys, as a key that passed through a Key-typed value reaches readSql.
const multiColumnKeys: Readonly<Record<MultiColumnKey, BucketKey | ItemKey>> = {
	"a composite row key": drafts.item(compositeId(["alice", "draft"])),
	"a composite row key from a string id": drafts.item('["alice","draft"]'),
	"a tuple bucket key": drafts.bucket.ownerSlug({ owner: "alice", slug: "draft" }),
};

const LISTENS = "listens on ";
const SENDS = "sends its statement";

// A read must listen before it sends its statement, so a change between the two still reaches it. Only then the keys stand alone.
function keysOrOrder(log: readonly string[]) {
	const [first] = log;
	return first?.startsWith(LISTENS) === true && log.length === 2 && log[1] === SENDS ? first.slice(LISTENS.length) : log.join(", then ");
}

function observed(read: Reading) {
	return Effect.suspend(() => {
		const log: string[] = [];
		return read.pipe(
			Effect.provideService(ReadRecorder, (keys) =>
				Effect.sync(() => {
					log.push(`${LISTENS}${keys.length === 0 ? "nothing" : keys.map(keyWords).join(", ")}`);
				}),
			),
			Effect.provideService(Statement.CurrentTransformer, (statement) =>
				Effect.sync(() => {
					log.push(SENDS);
					return statement;
				}),
			),
			Effect.catchTag("NoSuchElementError", () => Effect.void),
			Effect.catchTag("MultiColumnKeyParameter", (refusal) => Effect.sync(() => log.push(`refuses: ${refusal.message}`))),
			Effect.orDie,
			Effect.map(() => keysOrOrder(log)),
		);
	});
}

function perform({ buckets: { keys, rows, tableName }, diary, ledger, numberedEntries, owned, sql }: Engine, read: Read): Reading {
	switch (read.call) {
		case "aggregate":
			return Effect.asVoid(rows.aggregate({ aggregates: { rows: { count: "*" } }, groupBy: ["owner"], where: read.where }));
		case "count":
			return Effect.asVoid(rows.count({ where: read.where }));
		case "findById":
			return Effect.asVoid(rows.findById(read.id));
		case "findDiaryDays":
			return Effect.asVoid(diary.entries.findMany({ where: { day: { in: numbered(read.days) }, ownerId: { in: read.owners } } }));
		case "findDiaryEntries":
			return Effect.asVoid(diary.entries.findMany({ where: read.where }));
		case "findDiaryOwners":
			return Effect.asVoid(diary.entries.findMany({ where: { ownerId: { in: numbered(read.owners).map((owner) => `owner ${owner}`) } } }));
		case "findCashEntry":
			return Effect.asVoid(ledger.entries.findById({ account: "cash", sequence: ID_BEYOND_NUMBER }));
		case "findEntryBySequence":
			return Effect.asVoid(numberedEntries.findById(ID_BEYOND_NUMBER));
		case "findMany":
			return Effect.asVoid(rows.findMany(read.where === undefined ? {} : { where: read.where }));
		case "findOne":
			return Effect.asVoid(rows.findOne({ where: read.where }));
		case "findOwnedRow":
			return Effect.asVoid(owned.findById({ id: read.id, ownerId: read.ownerId }));
		case "findOwnedRows":
			return Effect.asVoid(owned.findMany({ where: read.where }));
		case "latestPerGroup":
			return Effect.asVoid(
				rows.latestPerGroup({ limit: 1, orderBy: [{ direction: "desc", field: "id" }], partitionBy: ["listId"], where: read.where }),
			);
		case "readSql":
			return readSql`select id from ${sql(tableName)} where owner = ${keys.bucket.owner(read.owner)} or id = ${keys.item(read.id)}`.pipe(
				Effect.provideService(SqlClient.SqlClient, sql),
				Effect.asVoid,
			);
		case "readSqlBySlug":
			return readSql`select id from ${sql(tableName)} where slug = ${multiColumnKeys[read.key]}`.pipe(
				Effect.provideService(SqlClient.SqlClient, sql),
				Effect.asVoid,
			);
		case "select":
			return Effect.asVoid(Effect.flatMap(rows.select({ where: read.where }).statement, (statement) => sql`${statement}`));
	}
}

export const readKeys = storyKit({
	...onPostgres,
	create: () => engine,
	name: "keys that PostgreSQL repository and raw SQL reads record",
	stages: [],
	verbs: (current, story) => ({
		announcedWhen: (write: TwoPartWrite) =>
			Effect.gen(function* () {
				story.tell(write);
				const capture = yield* makeCapture<unknown>();
				yield* Effect.provide(twoPartWrites(current)[write], capture.layer(ChangeObserver));
				const announced = (yield* capture.attempted).flat().map(String);
				return announced.filter((key) => key.includes(":")).map((key) => `record ${key.slice(key.indexOf(":") + 1)}`);
			}),
		read: (read: Read) => {
			story.tell(`${read.call} reads ${described(read)}`);
			return observed(perform(current, read));
		},
	}),
});

function described(read: Read) {
	switch (read.call) {
		case "findById":
			return `row ${read.id}`;
		case "findDiaryDays":
			return `the diary entries of ${read.owners.join(" and ")} for days 1 to ${read.days}`;
		case "findDiaryOwners":
			return `the diary entries of ${read.owners} owners`;
		case "findCashEntry":
			return `the cash entry at sequence ${ID_BEYOND_NUMBER}`;
		case "findEntryBySequence":
			return `the entry with sequence ${ID_BEYOND_NUMBER} as its whole id`;
		case "findOwnedRow":
			return `owned row ${read.id} of owner ${read.ownerId}, a composite id stored as text`;
		case "readSqlBySlug":
			return `raw SQL rows by slug, marking ${read.key} as the slug parameter`;
		case "readSql":
			return `raw SQL rows of owner ${read.owner} or with id ${read.id}, marking the owner bucket and the row`;
		case "aggregate":
		case "count":
		case "findMany":
		case "findOne":
		case "findOwnedRows":
		case "findDiaryEntries":
		case "latestPerGroup":
		case "select":
			return read.where === undefined ? "without a filter" : `where ${JSON.stringify(read.where)}`;
	}
}
