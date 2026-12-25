import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { diaryWire } from "#generated/test-support/Diary.ts";
import { PhotoId } from "#PhotoId.ts";
import { PhotoRef } from "#PhotoRef.ts";
import { keepPhotos } from "#server/keepPhotos.ts";
import { StoredEntries } from "#test/StoredEntries.ts";

// A diary whose entries the writer may show to one other person, or to everybody.
const Write = command("write", {
	payload: { photoIds: Schema.Array(PhotoId), published: Schema.Boolean, shownTo: Schema.NullOr(Schema.String), title: Schema.String },
	*run({ photoIds, published, shownTo, title }) {
		const { id } = yield* SessionUser;
		const entries = yield* StoredEntries;
		const sql = yield* SqlClient.SqlClient;
		yield* Effect.gen(function* () {
			yield* entries.insert({ published, shownTo, title, writer: id });
			for (const photoId of photoIds) {
				yield* sql`insert into entry_photos (title, photo_id) values (${title}, ${photoId})`;
			}
			yield* keepPhotos(id, photoIds);
		}).pipe(transact());
	},
});

const Tear = command("tear", {
	payload: { title: Schema.String },
	*run({ title }) {
		const { id } = yield* SessionUser;
		yield* (yield* StoredEntries).delete({ title, writer: id });
	},
});

const List = query("list", {
	*run() {
		const { id } = yield* SessionUser;
		const written = yield* (yield* StoredEntries).findMany({ where: { writer: id } });
		return yield* Effect.forEach(written, ({ title }) =>
			readSql(PhotoRef)`select id, width, height from photos join entry_photos on photo_id = id where title = ${title}`.pipe(
				Effect.map((photos) => ({ photos, title })),
			),
		);
	},
});

export const Diary = defineModule({ middleware: AuthenticatedUser, name: "diary", operations: [Write, Tear, List], wire: diaryWire });
