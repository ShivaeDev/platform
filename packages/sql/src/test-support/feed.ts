import * as PgClient from "@effect/sql-pg/PgClient";
import { Deferred, Effect, Exit, Layer, Queue, Schema } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { Model } from "effect/schema";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection, type Key } from "@shivaedev/changes/keys.ts";
import { postgresChanges } from "#postgresChanges.ts";
import { elsewhere } from "#test/elsewhere.ts";
import { makeRepository } from "#test/makeRepository.ts";
import { sqlStory } from "#test/sqlStory.ts";
import { watched } from "#test/watched.ts";
import { invalidateOnCommit } from "#transact.ts";

class Row extends Model.Class<Row>("Row")({ id: Schema.Int, list: bucket(Schema.Number) }) {}

export const rowKeys = collection("rows", Schema.Number, { list: Schema.Number });
const decodeJson = Schema.decodeUnknownEffect(Schema.fromJsonString(Schema.Unknown));

function changed(id: number, publication: "local" | "shared" = "shared") {
	return invalidateOnCommit([rowKeys.item(id), rowKeys.bucket.list(id * 10)], { publication });
}

// Runs the change feed in this process, whose readers wait, and another host that hears what the feed sends.
const feedListens = Effect.fnUntraced(function* (readers: Readonly<Record<string, Key | string>> = {}, channel = "feed") {
	const heard: string[] = [];
	const context = yield* Layer.build(
		postgresChanges({
			channel,
			client: yield* PgClient.PgClient,
			resync: Effect.sync(() => heard.push("everything")),
			synced: ({ client, id }) => Effect.sync(() => heard.push(`sync token ${id} of ${client}`)),
		}),
	);
	heard.length = 0;
	const host = yield* elsewhere();
	const arrived = yield* host.sql.listen(channel);
	yield* watched(readers, heard);
	const reactivity = yield* Reactivity.Reactivity;
	let settles = 0;
	function hostSends(payload: string) {
		return Effect.asVoid(host.sql`select pg_notify(${channel}, ${payload})`);
	}
	// PostgreSQL delivers in commit order, so once a message sent now is here, everything before it is too.
	const settled = Effect.gen(function* () {
		settles += 1;
		const mark = `settled ${settles}`;
		const here = yield* Deferred.make<void>();
		const stop = reactivity.registerUnsafe([mark], () => Deferred.doneUnsafe(here, Exit.void));
		yield* hostSends(JSON.stringify([mark]));
		yield* Deferred.await(here);
		stop();
		return JSON.stringify([mark]);
	});
	return {
		heard: () => Effect.map(settled, () => heard.splice(0)),
		hostSends,
		on: Effect.provideContext(context),
		sent: Effect.fnUntraced(function* () {
			const last = yield* settled;
			const messages: unknown[] = [];
			for (let { payload } = yield* Queue.take(arrived); payload !== last; { payload } = yield* Queue.take(arrived)) {
				if (!payload.startsWith('["settled')) {
					messages.push(yield* decodeJson(payload));
				}
			}
			return messages;
		}),
	};
});

export const feed = sqlStory({
	name: "change feed",
	repositories: Effect.all({ rows: makeRepository(Row, { table: rowKeys }) }),
	tables: "create table rows (id integer primary key, list integer not null)",
	verbs: { changed, feedListens },
});
