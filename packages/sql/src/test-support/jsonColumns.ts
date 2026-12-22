import { Effect, Option, Schema } from "effect";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { json } from "#json.ts";
import { jsonb } from "#jsonb.ts";
import { makeRepository } from "#repository.ts";
import { onPostgres } from "#test/engines.ts";
import { attempt } from "#test/outcome.ts";
import { ownTable, uniqueTable } from "#test/writeTables.ts";

const Message = Schema.NullOr(Schema.Record(Schema.String, Schema.Unknown));

class Turn extends Model.Class<Turn>("JsonColumnTurn")({
	id: Schema.Int,
	indexed: jsonb(Message),
	message: json(Message),
	reply: json(Message),
}) {}

const jsonColumnEngine = Effect.fnUntraced(function* () {
	const sql = yield* SqlClient.SqlClient;
	const tableName = uniqueTable("json_columns");
	yield* ownTable(sql, tableName, sql`id integer primary key, message json, indexed jsonb, reply json`);
	const turns = yield* makeRepository(Turn, { idColumn: "id", spanPrefix: "Turn", tableName });
	return { sql, tableName, turns };
});

type JsonColumnEngine = Effect.Success<ReturnType<typeof jsonColumnEngine>>;

const isMessage = Schema.is(Message);

export const jsonColumns = storyKit({
	...onPostgres,
	create: jsonColumnEngine,
	name: "PostgreSQL json columns",
	stages: ["rows"],
	verbs: ({ sql, tableName, turns }: JsonColumnEngine, story) => {
		function read(column: "indexed" | "message") {
			return Effect.map(attempt(turns.findOne({ select: [column] })), (turn) =>
				typeof turn === "string" ? turn : JSON.stringify(Option.getOrThrow(turn)[column]),
			);
		}
		return {
			jsonbMessage: () => read("indexed"),
			jsonMessage: () => read("message"),
			// A story writes a message as JSON text, because parsing keeps the keys in the order the text has them.
			saveTurn: (written: string) =>
				Effect.suspend(() => {
					story.tell(`a turn is saved with the message ${written} in its json and its jsonb column and no reply`);
					const message: unknown = JSON.parse(written);
					return isMessage(message)
						? turns.insertVoid({ id: 1, indexed: message, message, reply: null })
						: Effect.die(new Error(`${written} is not a message`));
				}),
			storedReply: () =>
				Effect.map(sql<{ readonly reply: string | null }>`select reply::text as reply from ${sql(tableName)}`, ([row]) =>
					row === undefined ? "no turn" : (row.reply ?? "SQL NULL"),
				),
		};
	},
});

export function storedByAnotherClient(message: string) {
	return jsonColumns.trait("rows", `another client stored the message ${message} in the json and the jsonb column`, ({ sql, tableName }) =>
		Effect.asVoid(sql`insert into ${sql(tableName)} (id, message, indexed) values (1, ${message}::json, ${message}::jsonb)`),
	);
}
