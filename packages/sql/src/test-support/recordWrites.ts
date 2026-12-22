import type { Effect } from "effect";
import type { BucketRow, bucketRows } from "#test/bucketRows.ts";

const COLUMNS = { updateColumns: ["listId", "owner"] } as const;
const WHEN_IN_LIST_1 = { ...COLUMNS, updateWhere: { listId: 1 } } as const;
const WHEN_IN_LIST_9 = { ...COLUMNS, updateWhere: { listId: 9 } } as const;

function forBob() {
	return { listId: 2, owner: "bob", slug: crypto.randomUUID() };
}

export function recordWrites({ rows, versioned }: Effect.Success<typeof bucketRows>) {
	function toBob(record: BucketRow) {
		return { ...record, listId: 2, owner: "bob" };
	}
	return {
		clearList: (record: BucketRow) => rows.update({ ...record, listId: null }),
		conditionalUpsert: (record: BucketRow) => rows.upsert(toBob(record), WHEN_IN_LIST_1),
		conditionalUpsertMany: (record: BucketRow) => rows.upsertMany([toBob(record)], WHEN_IN_LIST_1),
		delete: ({ id }: BucketRow) => rows.delete(id),
		deleteMissing: ({ id }: BucketRow) => rows.delete(id + 1000),
		insert: () => rows.insert(forBob()),
		insertMany: () => rows.insertMany([forBob()]),
		insertManyOrIgnoreTaken: ({ slug }: BucketRow) => rows.insertManyOrIgnore([{ ...forBob(), slug }]),
		insertOrIgnore: () => rows.insertOrIgnore(forBob()),
		insertOrIgnoreTaken: ({ slug }: BucketRow) => rows.insertOrIgnore({ ...forBob(), slug }),
		insertVoid: () => rows.insertVoid(forBob()),
		unmatchedUpsert: (record: BucketRow) => rows.upsert(toBob(record), WHEN_IN_LIST_9),
		update: (record: BucketRow) => rows.update(toBob(record)),
		updateVoid: (record: BucketRow) => rows.updateVoid(toBob(record)),
		upsert: (record: BucketRow) => rows.upsert(toBob(record), COLUMNS),
		upsertMany: (record: BucketRow) => rows.upsertMany([toBob(record)], COLUMNS),
		versionedDelete: ({ id, version }: BucketRow) => versioned.delete(id, version),
		versionedInsertOrIgnore: () => versioned.insertOrIgnore(forBob()),
		versionedInsertVoid: () => versioned.insertVoid(forBob()),
		versionedUpdate: (record: BucketRow) => versioned.update(toBob(record)),
		versionedUpdateVoid: (record: BucketRow) => versioned.updateVoid(toBob(record)),
	} as const;
}

export function wideWrites({ rows }: Effect.Success<typeof bucketRows>) {
	function numbered(count: number) {
		return Array.from({ length: count }, (_, index) => ({ listId: 1, owner: "alice", slug: `record ${index}` }));
	}
	return {
		deleteWhere: () => rows.delete({ listId: 1 }),
		insertMany: (count: number) => rows.insertMany(numbered(count)),
		insertManyOrIgnore: (count: number) => rows.insertManyOrIgnore(numbered(count)),
		upsertMany: (count: number) => rows.upsertMany(numbered(count), COLUMNS),
	} as const;
}

export type WideWrite = keyof ReturnType<typeof wideWrites>;
export type Write = keyof ReturnType<typeof recordWrites>;
