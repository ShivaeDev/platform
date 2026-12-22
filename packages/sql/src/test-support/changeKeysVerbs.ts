import { Cause, Effect, Exit, Option, Order, Schema } from "effect";
import type * as Reactivity from "effect/reactivity/Reactivity";
import type { SqlClient } from "effect/sql";
import type { Capture } from "@shivaedev/changes/capture.ts";
import { type BucketKey, type ItemKey, invalidationKeys } from "@shivaedev/changes/keys.ts";
import { unobserved } from "@shivaedev/changes/observe.ts";
import { expectPublished } from "@shivaedev/test-kits/sql/testing.ts";
import type { Body, Step } from "#test/body.ts";
import type { bucketRows } from "#test/bucketRows.ts";
import { outcomeOf } from "#test/outcome.ts";
import { recordWrites, type WideWrite, type Write, wideWrites } from "#test/recordWrites.ts";
import { Rejected } from "#test/transactionEngine.ts";
import { UnannouncedWrites, withChangeCoverage } from "#test/withChangeCoverage.ts";
import { ChangeObserver, invalidateOnCommit, transact } from "#transact.ts";

type Records = Effect.Success<typeof bucketRows>;

export interface ChangeKeysEngine {
	readonly capture: Capture<unknown>;
	readonly reactivity: Reactivity.Reactivity;
	readonly records: Records;
	readonly sql: SqlClient.SqlClient;
	readonly woken: string[];
}

const decodeBucket = Schema.decodeUnknownOption(
	Schema.fromJsonString(Schema.Tuple([Schema.Literal("bucket"), Schema.String, Schema.String, Schema.Union([Schema.String, Schema.Number])])),
);

export function keysIn({ bucket, item }: Records["keys"], words: readonly string[]): (BucketKey | ItemKey)[] {
	return words.flatMap((word): (BucketKey | ItemKey)[] => {
		const [kind, value = ""] = word.split(" ");
		switch (kind) {
			case "list":
				return [bucket.listId(Number(value))];
			case "owner":
				return [bucket.owner(value)];
			case "record":
				return [item(Number(value))];
			default:
				return [];
		}
	});
}

export function changeKeysVerbs({ capture, records, sql, woken }: ChangeKeysEngine, tell: (line: string) => void) {
	const { keys, rows, tableName } = records;
	const writes = recordWrites(records);
	const wide = wideWrites(records);
	function wordOf(key: unknown) {
		const text = String(key);
		const found = decodeBucket(text);
		if (Option.isSome(found)) {
			return `${found.value[2].replace("listId", "list")} ${found.value[3]}`;
		}
		return text === tableName ? "the table" : text.replace(`${tableName}:`, "record ");
	}
	function keysOf(words: readonly string[]) {
		const others = words.filter((word) => keysIn(keys, [word]).length === 0).map((word) => (word === "the table" ? tableName : word));
		return [...invalidationKeys(keysIn(keys, words)), ...others];
	}
	function observed<A, E, R>(effect: Effect.Effect<A, E, R>) {
		return Effect.flatMap(ChangeObserver, (observer) => (observer === unobserved ? Effect.provide(effect, capture.layer(ChangeObserver)) : effect));
	}
	function ending(exit: Exit.Exit<unknown, unknown>) {
		const error = Exit.isFailure(exit) ? Option.getOrUndefined(Cause.findErrorOption(exit.cause)) : undefined;
		return error instanceof UnannouncedWrites
			? `unannounced writes to ${error.tables.map((table) => (table === tableName ? "the table" : table)).join(", ")}`
			: outcomeOf(exit);
	}
	function batches(read: Effect.Effect<readonly (readonly unknown[])[]>) {
		return Effect.map(read, (found) => found.map((batch) => batch.map(wordOf).toSorted(Order.String)));
	}
	const announced = Effect.map(batches(capture.attempted), (found) => found.flat());
	function announcedDuring<A, E, R>(write: Effect.Effect<A, E, R>) {
		return Effect.gen(function* () {
			const before = yield* announced;
			yield* observed(write);
			return (yield* announced).slice(before.length);
		});
	}
	return {
		announced: () => announced,
		announcedBy: (write: Write) =>
			Effect.gen(function* () {
				tell(`alice has a record in list 1, and ${write} runs`);
				const record = yield* rows.insert({ listId: 1, owner: "alice", slug: crypto.randomUUID() });
				const words = yield* announcedDuring(writes[write](record));
				return words
					.map((word) => (word === `record ${record.id}` ? "the record" : word.replace(/^record .+/u, "a new record")))
					.toSorted(Order.String);
			}),
		announcedByMany: (write: WideWrite, count: number) =>
			Effect.gen(function* () {
				tell(`${write} writes ${count} records in list 1 for alice`);
				const words = yield* announcedDuring(wide[write](count));
				const others = words.filter((word) => !word.startsWith("record "));
				return [`${new Set(words).size - others.length} records`, ...others];
			}),
		checkAnnounced: <TStep extends Step, A>(body: Body<TStep, A>, declares: readonly string[] = []) =>
			Effect.suspend(() => {
				tell(`the change coverage check runs a body that declares ${declares.length === 0 ? "nothing" : declares.join(", ")}`);
				const options = declares.length === 0 ? undefined : { covers: { [tableName]: keysIn(keys, declares) } };
				return Effect.map(Effect.exit(observed(withChangeCoverage(Effect.gen(body), options))), ending);
			}),
		discarded: () => batches(capture.discarded),
		expectingPublished: <TStep extends Step, A>(words: readonly string[], body: Body<TStep, A>) =>
			Effect.suspend(() => {
				tell(`expectPublished expects ${words.length === 0 ? "no keys" : words.join(", ")}`);
				return Effect.map(Effect.exit(observed(expectPublished(keysOf(words))(Effect.gen(body)))), ending);
			}),
		insertRecord: (listId: number, owner: string) =>
			Effect.suspend(() => {
				tell(`${owner} saves a record in list ${listId}`);
				return observed(rows.insert({ listId, owner, slug: crypto.randomUUID() }));
			}),
		insertRecordWithRawSql: (id: number) =>
			Effect.suspend(() => {
				tell(`raw SQL saves record ${id} in list 1 for alice`);
				return sql`insert into ${sql(tableName)} (id, "listId", owner, slug) overriding system value values (${id}, '1', 'alice', ${`raw ${id}`})`;
			}),
		inTransaction: <TStep extends Step, A>(body: Body<TStep, A>) =>
			Effect.suspend(() => {
				tell("a transaction begins");
				return Effect.map(Effect.exit(observed(transact(Effect.gen(body)))), ending);
			}),
		record: (words: readonly string[]) =>
			Effect.suspend(() => {
				tell(`the body announces ${words.join(", ")}`);
				return invalidateOnCommit(keysOf(words));
			}),
		recorded: () => batches(capture.recorded),
		rejects: () =>
			Effect.suspend(() => {
				tell("the body rejects its work");
				return Effect.fail(new Rejected({ message: "rejected" }));
			}),
		storedRecords: () => Effect.map(rows.findMany({ orderBy: { direction: "asc", field: "id" } }), (found) => found.map(({ id }) => id)),
		woken: () => Effect.sync(() => woken.splice(0)),
	};
}
