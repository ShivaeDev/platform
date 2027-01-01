import { Effect, Order, Schema } from "effect";
import { Model } from "effect/schema";
import { Statement } from "effect/sql";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection, readKeys } from "@shivaedev/changes/keys.ts";
import { ReadRecorder } from "@shivaedev/changes/readRecorder.ts";
import { int8 } from "#int8.ts";
import { PAGES, pagesOfOwners } from "#test/documents.ts";
import { Generated } from "#test/Generated.ts";
import { makeRepository } from "#test/makeRepository.ts";
import { sqlStory } from "#test/sqlStory.ts";

const columns = {
	id: Generated,
	listId: bucket(Schema.NullOr(Schema.NumberFromString)),
	owner: bucket(Schema.String),
	slug: Schema.String,
};
class Row extends Model.Class<Row>("Row")(columns) {}
class VersionedRow extends Model.Class<VersionedRow>("VersionedRow")({ ...columns, version: Generated }) {}

class Entry extends Model.Class<Entry>("Entry")({ account: Schema.String, sequence: int8(Schema.BigInt) }) {}

export const recordKeys = collection("records", Schema.Number, { listId: Schema.Number, owner: Schema.String });

const options = { conflictColumns: ["slug"], table: recordKeys } as const;

export const records = sqlStory({
	name: "announced records",
	repositories: Effect.all({
		entries: makeRepository(Entry, { idColumn: ["account", "sequence"], table: "entries" }),
		numberedEntries: makeRepository(Entry, { idColumn: "sequence", table: "entries" }),
		pages: pagesOfOwners,
		records: makeRepository(Row, options),
		versioned: makeRepository(VersionedRow, options),
	}),
	tables: `create table records (id integer generated always as identity primary key, "listId" text, owner text not null, slug text unique not null,
			version integer not null default 0);
		create table entries (account text not null, sequence bigint not null, primary key (account, sequence));
		${PAGES}`,
	verbs: { listened },
});

export function inWords(keys: readonly unknown[]) {
	return [...new Set(keys)]
		.map((key) =>
			String(key)
				.replace(/^\["bucket","records","(?<field>\w+)",(?<value>.+)\]$/u, "$<field> $<value>")
				.replace(/^\w+:(?=.)/u, "row "),
		)
		.toSorted(Order.String);
}

// The keys that a read listens on. It must listen before it sends its statement, or it misses a change between the two.
export function listened<E, R>(read: Effect.Effect<unknown, E, R>) {
	return Effect.suspend(() => {
		const keys: string[] = [];
		let sent = false;
		return Effect.exit(read).pipe(
			Effect.provideService(ReadRecorder, (listening) =>
				Effect.sync(() => keys.push(...(sent ? ["too late"] : readKeys(listening).filter((key) => !key.endsWith(":*"))))),
			),
			Effect.provideService(Statement.CurrentTransformer, (statement) =>
				Effect.sync(() => {
					sent = true;
					return statement;
				}),
			),
			Effect.map(() => inWords(keys)),
		);
	});
}
