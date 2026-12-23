import { Effect } from "effect";
import { RpcGroup } from "effect/rpc";
import { Migrator, SqlClient } from "effect/sql";
import type { AppDescription } from "@shivaedev/server/AppDescription.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appTestDatabase } from "#host/appTestDatabase.ts";

const group = RpcGroup.make();
const booksTable = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create table books (title text not null, page_count integer not null)`;
});

const app = {
	database: { migrationsTable: "shelf_migrations" },
	modules: appModules([
		{ group, handlers: rpcHandlers(group, {}), migrations: { loader: Migrator.fromRecord({ "0001_books": booksTable }) }, name: "books" },
	]),
} satisfies AppDescription;

export const shelf = storyKit({
	...appTestDatabase(app),
	create: () => SqlClient.SqlClient,
	name: "shelf",
	stages: [],
	verbs: (sql, story) => ({
		adds: (title: string, pageCount: number) => {
			story.tell(`${title} with ${pageCount} pages goes on the shelf`);
			return sql`insert into books ${sql.insert({ pageCount, title })}`;
		},
		books: () => sql`select * from books`,
		migrations: () => sql`select name from shelf_migrations`,
	}),
});
