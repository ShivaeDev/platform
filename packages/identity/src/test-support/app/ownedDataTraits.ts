import { Effect, type Schema } from "effect";
import { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import { keepDeleted } from "@shivaedev/sql/keepDeleted.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { inHost } from "#test/app/accountDataVerbs.ts";
import { ownedModels } from "#test/app/ownedModels.ts";
import { emailOf } from "#test/app/people.ts";
import { type HandOverRefused, projectsGoToBob } from "#test/app/projectHandOver.ts";
import { type State, started } from "#test/app/state.ts";
import { app, configured } from "#test/app/story.ts";

const PEOPLE = ["alice", "bob"] as const;

function idOf(state: State, name: string) {
	return state.accounts.get(name)?.user.id ?? name;
}

function tables(
	line: string,
	models: readonly (keyof typeof ownedModels)[],
	create: (sql: SqlClient.SqlClient, state: State) => Effect.Effect<unknown, Schema.SchemaError | SqlError, SqlClient.SqlClient>,
) {
	return app.trait("accounts", line, function* (state) {
		yield* create(yield* SqlClient.SqlClient, state);
		yield* Effect.forEach(models, (model) => inHost(started(state), ownedModels[model]));
	});
}

function ofEach(state: State, insert: (name: string, userId: string, id: number) => Effect.Effect<unknown, SqlError>) {
	return Effect.forEach(PEOPLE, (name, index) => insert(name, idOf(state, name), index + 1), { discard: true });
}

export const notesAndBookmarks = tables(
	"alice and bob own notes, which hold a server-only share token, and bookmarks; one bookmark has no owner",
	["notes", "bookmarks"],
	Effect.fnUntraced(function* (sql, state) {
		yield* sql`create table notes (id serial primary key, title text not null, share_token text not null,
			user_id text not null references "user" (id) on delete cascade)`;
		yield* sql`create table bookmarks (id serial primary key, title text not null, user_id text references "user" (id) on delete set null)`;
		yield* ofEach(state, (name, userId) =>
			Effect.andThen(
				sql`insert into notes (title, share_token, user_id) values (${`${name}'s note`}, ${`${name}-share-token`}, ${userId})`,
				sql`insert into bookmarks (title, user_id) values (${`${name}'s bookmark`}, ${userId})`,
			),
		);
		yield* sql`insert into bookmarks (title) values ('unowned bookmark')`;
	}),
);

export const deletedAlbums = tables(
	"alice and bob each have an album that they deleted a moment ago",
	["albums"],
	Effect.fnUntraced(function* (sql, state) {
		yield* sql`create table albums (id integer primary key, title text not null, user_id text not null)`;
		yield* keepDeleted("albums");
		yield* ofEach(
			state,
			(name, userId, id) => sql`insert into albums (id, title, user_id, deleted_at) values (${id}, ${`${name}'s album`}, ${userId}, now())`,
		);
	}),
);

// Neither table has a key to the user, so only their models say whose rows they hold.
export const notesAndProjects = tables(
	"alice and bob each own a note and a project",
	["notes", "projects"],
	Effect.fnUntraced(function* (sql, state) {
		yield* sql`create table notes (id serial primary key, title text not null, share_token text not null, user_id text not null)`;
		yield* sql`create table projects (id serial primary key, user_id text not null)`;
		yield* ofEach(state, (name, userId) =>
			Effect.andThen(
				sql`insert into notes (title, share_token, user_id) values (${`${name}'s note`}, 'token', ${userId})`,
				sql`insert into projects (user_id) values (${userId})`,
			),
		);
	}),
);

export const notifiedPhones = tables("alice and bob each own a project and a phone that gets notifications", ["phones", "projects"], (sql, state) =>
	Effect.forEach(["phones", "projects"], (table) =>
		Effect.andThen(
			sql`create table ${sql(table)} (id integer primary key, user_id text not null)`,
			ofEach(state, (_name, userId, id) => sql`insert into ${sql(table)} (id, user_id) values (${id}, ${userId})`),
		),
	),
);

export const memoTables = tables(
	"alice and bob each have a memo in memos and in archived_memos, two tables whose repositories share one model",
	["memos", "archivedMemos"],
	(sql, state) =>
		Effect.forEach(["memos", "archived_memos"], (table) =>
			Effect.andThen(
				sql`create table ${sql(table)} (id integer primary key, text text not null, user_id text not null)`,
				ofEach(state, (name, userId, id) => sql`insert into ${sql(table)} (id, text, user_id) values (${id}, ${`${name}'s ${table}`}, ${userId})`),
			),
		),
);

export const listEntries = tables(
	"alice has a grocery-list entry with a generated id, a creation time, a bucket list id and no note",
	["entries"],
	Effect.fnUntraced(function* (sql, state) {
		yield* sql`create table entries (id serial primary key, created_at timestamptz not null, list_id text not null, note text,
			user_id text not null references "user" (id) on delete cascade)`;
		yield* sql`insert into entries (created_at, list_id, user_id) values ('2026-11-04T12:00:00Z', 'groceries', ${idOf(state, "alice")})`;
	}),
);

export const nights = tables(
	"alice has two nights in a table that counts in bigint, one longer than a JSON number can say and one that nobody measured",
	["nights"],
	Effect.fnUntraced(function* (sql, state) {
		yield* sql`create table nights (id integer primary key, asleep_for bigint, user_id text not null)`;
		yield* sql`insert into nights (id, asleep_for, user_id) values (1, 9007199254740993, ${idOf(state, "alice")}), (2, null, ${idOf(state, "alice")})`;
	}),
);

export const restrictChain = tables(
	"alice and bob each own a project, a task in it and a comment on it, and each reference holds its row back with RESTRICT or NO ACTION",
	["comments", "projects", "tasks"],
	Effect.fnUntraced(function* (sql, state) {
		yield* sql`create table projects (id integer primary key, user_id text not null)`;
		yield* sql`create table tasks (id integer primary key, project_id integer not null references projects (id) on delete restrict, user_id text not null)`;
		yield* sql`create table comments (id integer primary key, task_id integer not null references tasks (id) on delete no action, user_id text not null)`;
		yield* ofEach(state, (_name, userId, id) =>
			Effect.all([
				sql`insert into projects (id, user_id) values (${id}, ${userId})`,
				sql`insert into tasks (id, project_id, user_id) values (${id}, ${id}, ${userId})`,
				sql`insert into comments (id, task_id, user_id) values (${id}, ${id}, ${userId})`,
			]),
		);
	}),
);

export const ownedCycle = tables(
	"alice's draft and its revision hold each other back with RESTRICT, and the draft holds back her label",
	["drafts", "labels", "revisions"],
	Effect.fnUntraced(function* (sql, state) {
		const userId = idOf(state, "alice");
		yield* sql`create table labels (id integer primary key, user_id text not null)`;
		yield* sql`create table drafts (id integer primary key, label_id integer references labels (id) on delete restrict, revision_id integer, user_id text not null)`;
		yield* sql`create table revisions (id integer primary key, draft_id integer references drafts (id) on delete restrict, user_id text not null)`;
		yield* sql`alter table drafts add foreign key (revision_id) references revisions (id) on delete restrict`;
		yield* sql`insert into labels (id, user_id) values (1, ${userId})`;
		yield* sql`insert into drafts (id, label_id, user_id) values (1, 1, ${userId})`;
		yield* sql`insert into revisions (id, draft_id, user_id) values (1, 1, ${userId})`;
	}),
);

export const forgottenTable = tables(
	"a table with no repository refers to its owner through a cascading owner_id and to its editor through a nulling editor_id",
	[],
	(sql) =>
		sql`create table forgotten (id serial primary key, owner_id text references "user" (id) on delete cascade,
			editor_id text references "user" (id) on delete set null)`,
);

export const reviewedSettings = tables(
	"account settings belong to their owner_id, and an unmarked reviews table points its reviewer_id at that column",
	["accountSettings"],
	(sql) =>
		Effect.andThen(
			sql`create table account_settings (owner_id text primary key references "user" (id) on delete cascade, theme text not null)`,
			sql`create table reviews (id serial primary key, reviewer_id text not null references account_settings (owner_id))`,
		),
);

// A message is kept once for each of the two, so its owner is not always the client whose conversation it goes with.
export const coaching = tables(
	"alice and bob are each other's coach, and both conversations have a copy of one message for alice and one for bob, which go with the conversation",
	["conversations", "messages"],
	Effect.fnUntraced(function* (sql, state) {
		yield* sql`create table conversations (user_id text, coach_id text, primary key (user_id, coach_id))`;
		yield* sql`create table messages (id serial primary key, user_id text not null, client_id text not null, coach_id text not null,
			unique (client_id, id), foreign key (client_id, coach_id) references conversations (user_id, coach_id) on delete cascade)`;
		const [alice, bob] = [idOf(state, "alice"), idOf(state, "bob")];
		yield* sql`insert into conversations (user_id, coach_id) values (${alice}, ${bob}), (${bob}, ${alice})`;
		yield* sql`insert into messages (user_id, client_id, coach_id) select owner, user_id, coach_id
			from conversations, (values (${alice}), (${bob})) as people (owner)`;
	}),
);

export const besideCoaching = tables(
	"a message has reactions, whose table has no repository, and a conversation has plans, which may leave the coach open; both would go with it",
	["plans"],
	(sql) =>
		Effect.andThen(
			sql`create table reactions (client_id text not null, message_id integer not null,
				foreign key (client_id, message_id) references messages (client_id, id) on delete cascade)`,
			sql`create table plans (id serial primary key, user_id text not null, client_id text not null, coach_id text,
				foreign key (client_id, coach_id) references conversations (user_id, coach_id) on delete cascade)`,
		),
);

export const archivedNotes = tables(
	"another schema has a table for notes, and one called account like a table of auth, that refer to the user",
	[],
	(sql) =>
		Effect.all([
			sql`create schema archive`,
			sql`create table archive.account (user_id text references "user" (id) on delete cascade)`,
			sql`create table archive.notes (user_id text references "user" (id) on delete cascade)`,
		]),
);

export const requiredReviewAuthor = tables(
	"alice wrote a review whose author key becomes null when she goes, but the column refuses null",
	[],
	(sql, state) =>
		Effect.andThen(
			sql`create table reviews (id serial primary key, author_id text not null references "user" (id) on delete set null)`,
			sql`insert into reviews (author_id) values (${idOf(state, "alice")})`,
		),
);

export function pendingCodes(...names: string[]) {
	return app.trait(
		"accounts",
		`${names.join(", ")} each have a pending password reset, an email code, a two-factor code and a change-email code`,
		function* (state) {
			const { storeVerification } = yield* authTestDatabase;
			for (const name of names) {
				const id = idOf(state, name);
				yield* storeVerification(`reset-password:${name}-token`, id);
				yield* storeVerification(`email-verification-otp-${emailOf(name)}`, "123456:0");
				yield* storeVerification(`2fa-otp-${id}!`, "123456:0");
				yield* storeVerification(`change-email-otp-${id}:${emailOf(`${name}-new`)}`, "123456:0");
			}
		},
	);
}

export function givesProjectsToBob(ending?: Effect.Effect<void, HandOverRefused>) {
	return configured(`the app gives a leaving person's projects to bob${ending === undefined ? "" : ", and that fails at its end"}`, (settings) => {
		settings.handOvers = projectsGoToBob(ending);
	});
}

export const deletesWithoutRoles = configured("the app deletes accounts without roles and without a hand-over", (settings) => {
	settings.roles = undefined;
});
