import { expect } from "vitest";
import { whoseSql } from "#rules/stories/whoseSql.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";

const DIARY = {
	"src/server/fields.ts": `import { sharedWith } from "@shivaedev/sql/sharedWith.ts";
import { owner } from "@shivaedev/sql/owner.ts";

export const mine = { userId: owner(bucket(Schema.String)) };
export const inPot = { potId: sharedWith(Schema.NullOr(Schema.String)) };
`,
	"src/server/migrations/0001_notes.ts": `export const create = (sql: Sql) => sql\`create table notes (id text primary key, title text, user_id text not null)\`;
export const first = (sql: Sql) => sql\`update notes set title = ''\`;
`,
	"src/server/migrations/0002_pots.sql": `create table pot_items (id text primary key, name text, eaten boolean, "potId" text, user_id text not null);
create table tastes (id text primary key, name text);
alter table tastes add column pot_id text not null;
create table tags (name text);
`,
	"src/server/notes.ts": `import { anyone } from "@shivaedev/sql/anyone.ts";

export const own = (sql: Sql, userId: string) => sql\`select title from notes where user_id = \${userId}\`;
export const several = (sql: Sql, ids: string[]) => sql\`select title from notes n where \${sql.in("n.user_id", ids)}\`;
export const byId = (sql: Sql, id: string) => sql\`select user_id, title from notes where id = \${id}\`; // reported: Reaches anybody's notes. Add to its where \`user_id
export const mixedUp = (sql: Sql, userId: string) => sql\`select title from notes where id = \${userId}\`; // reported
export const notMine = (sql: Sql, userId: string) => sql\`select title from notes where user_id <> \${userId}\`; // reported
export const wipe = (sql: Sql, id: string) => sql\`delete from "notes" where id = \${id}\`; // reported
export const give = (sql: Sql, id: string, to: string) => sql\`update notes set user_id = \${to} where id = \${id}\`; // reported
export const titles = readSql(Title)\`select title from notes\`; // reported
export const report = (sql: Sql) => sql\`select count(*) from notes where \${anyone}\`;
export const write = (sql: Sql) => sql\`insert into notes (id) values ('1')\`;
export const pot = (sql: Sql, potId: string) => sql\`select name from pot_items where "potId" = \${potId}\`;
export const eaten = (sql: Sql) => sql\`select name from pot_items where eaten\`; // reported: signed-in person's id. Only
export const taste = (sql: Sql, id: string) => sql\`select name from tastes where id = \${id}\`; // reported
export const tastesOf = (sql: Sql, potId: string) => sql\`select name from tastes where pot_id = \${potId}\`;
export const tastes = (sql: Sql) => sql\`select name from tastes\`; // reported: after you checked
export const onlyShown = (sql: Sql, me: string) => sql\`select title, user_id = \${me} as mine from notes order by user_id = \${me} desc\`; // reported
export const tasted = (sql: Sql, me: string) => sql\`select n.title from notes n left join pot_items p on p.id = n.id and p.user_id = \${me} where n.id = '1'\`; // reported
export const together = readSql(Title)\`(select title from notes where id = '1') union (select title from notes)\`; // reported
export const takeOver = (sql: Sql, me: string) => sql\`insert into notes (id, user_id) values ('1', \${me}) on conflict (id) do update set title = ''\`; // reported
export const save = (sql: Sql, me: string) => sql\`insert into notes (id, user_id) values ('1', \${me}) on conflict (id) do update set title = '' where notes.user_id = excluded.user_id\`;
export const cast = (sql: Sql, me: string) => sql\`select title from notes where user_id::text = \${me} or user_id is not distinct from \${me}\`;
export const pairs = (sql: Sql, me: string, id: string) => sql\`select title from notes where (id, user_id) in ((\${id}, \${me}))\`;
export const tags = (sql: Sql) => sql\`select name from tags\`;
`,
};

ruleStory.it("SQL on a table that people own says whose rows it touches", [repositoryShows(DIARY)], function* ({ check, marked }) {
	yield* check(whoseSql);

	expect(yield* marked()).toStrictEqual(DIARY);
});
