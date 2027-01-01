import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { keepDeleted } from "@shivaedev/sql/keepDeleted.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { inHost } from "#test/app/accountDataVerbs.ts";
import { ownedModels } from "#test/app/ownedModels.ts";
import { emailOf } from "#test/app/people.ts";
import { type HandOverRefused, projectsGoToBob } from "#test/app/projectHandOver.ts";
import { type State, started } from "#test/app/state.ts";
import { app, configured } from "#test/app/story.ts";

function idOf(state: State, name: string) {
	return state.accounts.get(name)?.user.id ?? name;
}

// The SQL names a person as :alice or :bob, and stands for their id.
function tables(line: string, models: readonly (keyof typeof ownedModels)[], statements: string) {
	return app.trait("accounts", line, function* (state) {
		const sql = yield* SqlClient.SqlClient;
		const named = statements.replaceAll(/:(?<name>alice|bob)\b/gu, (_match, name: string) => `'${idOf(state, name)}'`);
		yield* Effect.forEach(named.split(";"), (statement) => sql.unsafe(statement));
		yield* Effect.forEach(models, (model) => inHost(started(state), ownedModels[model]));
	});
}

export const notesAndBookmarks = tables(
	"alice and bob own notes, which hold a server-only share token, and bookmarks; one bookmark has no owner",
	["notes", "bookmarks"],
	`create table notes (id serial primary key, title text not null, share_token text not null,
		user_id text not null references "user" (id) on delete cascade);
	create table bookmarks (id serial primary key, title text not null, user_id text references "user" (id) on delete set null);
	insert into notes (title, share_token, user_id) values ('alice''s note', 'alice-share-token', :alice), ('bob''s note', 'bob-share-token', :bob);
	insert into bookmarks (title, user_id) values ('alice''s bookmark', :alice), ('bob''s bookmark', :bob), ('unowned bookmark', null)`,
);

export const deletedAlbums = [
	tables(
		"alice and bob each have an album",
		["albums"],
		`create table albums (id integer primary key, title text not null, user_id text not null);
		insert into albums (id, title, user_id) values (1, 'alice''s album', :alice), (2, 'bob''s album', :bob)`,
	),
	app.trait("accounts", "they deleted it a moment ago", function* () {
		yield* keepDeleted("albums");
		yield* (yield* SqlClient.SqlClient)`update albums set deleted_at = now()`;
	}),
];

export const notesAndProjects = tables(
	"alice and bob each own a note and a project",
	["notes", "projects"],
	`create table notes (id serial primary key, title text not null, share_token text not null, user_id text not null);
	create table projects (id serial primary key, user_id text not null);
	insert into notes (title, share_token, user_id) values ('alice''s note', 'token', :alice), ('bob''s note', 'token', :bob);
	insert into projects (user_id) values (:alice), (:bob)`,
);

export const notifiedPhones = tables(
	"alice and bob each own a project and a phone that gets notifications",
	["phones", "projects"],
	`create table phones (id integer primary key, user_id text not null);
	create table projects (id integer primary key, user_id text not null);
	insert into phones (id, user_id) values (1, :alice), (2, :bob);
	insert into projects (id, user_id) values (1, :alice), (2, :bob)`,
);

export const memoTables = tables(
	"alice and bob each have a memo in memos and in archived_memos, two tables whose repositories share one model",
	["memos", "archivedMemos"],
	`create table memos (id integer primary key, text text not null, user_id text not null);
	create table archived_memos (id integer primary key, text text not null, user_id text not null);
	insert into memos (id, text, user_id) values (1, 'alice''s memos', :alice), (2, 'bob''s memos', :bob);
	insert into archived_memos (id, text, user_id) values (1, 'alice''s archived_memos', :alice), (2, 'bob''s archived_memos', :bob)`,
);

export const listEntries = tables(
	"alice has a grocery-list entry with a generated id, a creation time, a bucket list id and no note",
	["entries"],
	`create table entries (id serial primary key, created_at timestamptz not null, list_id text not null, note text,
		user_id text not null references "user" (id) on delete cascade);
	insert into entries (created_at, list_id, user_id) values ('2026-11-04T12:00:00Z', 'groceries', :alice)`,
);

export const nights = tables(
	"alice has two nights in a table that counts in bigint, one longer than a JSON number can say and one that nobody measured",
	["nights"],
	`create table nights (id integer primary key, asleep_for bigint, user_id text not null);
	insert into nights (id, asleep_for, user_id) values (1, 9007199254740993, :alice), (2, null, :alice)`,
);

export const restrictChain = tables(
	"alice and bob each own a project, a task in it and a comment on it, and each reference holds its row back with RESTRICT or NO ACTION",
	["comments", "projects", "tasks"],
	`create table projects (id integer primary key, user_id text not null);
	create table tasks (id integer primary key, project_id integer not null references projects (id) on delete restrict, user_id text not null);
	create table comments (id integer primary key, task_id integer not null references tasks (id) on delete no action, user_id text not null);
	insert into projects (id, user_id) values (1, :alice), (2, :bob);
	insert into tasks (id, project_id, user_id) values (1, 1, :alice), (2, 2, :bob);
	insert into comments (id, task_id, user_id) values (1, 1, :alice), (2, 2, :bob)`,
);

export const ownedCycle = tables(
	"alice's draft and its revision hold each other back with RESTRICT, and the draft holds back her label",
	["drafts", "labels", "revisions"],
	`create table labels (id integer primary key, user_id text not null);
	create table drafts (id integer primary key, label_id integer references labels (id) on delete restrict, revision_id integer, user_id text not null);
	create table revisions (id integer primary key, draft_id integer references drafts (id) on delete restrict, user_id text not null);
	alter table drafts add foreign key (revision_id) references revisions (id) on delete restrict;
	insert into labels (id, user_id) values (1, :alice);
	insert into drafts (id, label_id, user_id) values (1, 1, :alice);
	insert into revisions (id, draft_id, user_id) values (1, 1, :alice)`,
);

export const forgottenTable = tables(
	"a table with no repository refers to its owner through a cascading owner_id and to its editor through a nulling editor_id",
	[],
	`create table forgotten (id serial primary key, owner_id text references "user" (id) on delete cascade,
		editor_id text references "user" (id) on delete set null)`,
);

export const reviewedSettings = tables(
	"account settings belong to their owner_id, and an unmarked reviews table points its reviewer_id at that column",
	["accountSettings"],
	`create table account_settings (owner_id text primary key references "user" (id) on delete cascade, theme text not null);
	create table reviews (id serial primary key, reviewer_id text not null references account_settings (owner_id))`,
);

// A message is kept once for each of the two, so its owner is not always the client whose conversation it goes with.
export const coaching = tables(
	"alice and bob are each other's coach, and both conversations have a copy of one message for alice and one for bob, which go with the conversation",
	["conversations", "messages"],
	`create table conversations (user_id text, coach_id text, primary key (user_id, coach_id));
	create table messages (id serial primary key, user_id text not null, client_id text not null, coach_id text not null,
		unique (client_id, id), foreign key (client_id, coach_id) references conversations (user_id, coach_id) on delete cascade);
	insert into conversations (user_id, coach_id) values (:alice, :bob), (:bob, :alice);
	insert into messages (user_id, client_id, coach_id) select owner, user_id, coach_id from conversations, (values (:alice), (:bob)) as people (owner)`,
);

export const besideCoaching = tables(
	"a message has reactions, whose table has no repository, and a conversation has plans, which may leave the coach open; both would go with it",
	["plans"],
	`create table reactions (client_id text not null, message_id integer not null,
		foreign key (client_id, message_id) references messages (client_id, id) on delete cascade);
	create table plans (id serial primary key, user_id text not null, client_id text not null, coach_id text,
		foreign key (client_id, coach_id) references conversations (user_id, coach_id) on delete cascade)`,
);

export const archivedNotes = tables(
	"another schema has a table for notes, and one called account like a table of auth, that refer to the user",
	[],
	`create schema archive;
	create table archive.account (user_id text references "user" (id) on delete cascade);
	create table archive.notes (user_id text references "user" (id) on delete cascade)`,
);

export const requiredReviewAuthor = tables(
	"alice wrote a review whose author key becomes null when she goes, but the column refuses null",
	[],
	`create table reviews (id serial primary key, author_id text not null references "user" (id) on delete set null);
	insert into reviews (author_id) values (:alice)`,
);

export function pendingCodes(...names: string[]) {
	const line = `${names.join(", ")} each have a pending password reset, an email code, a two-factor code and a change-email code`;
	return app.trait("accounts", line, function* (state) {
		const { storeVerification } = yield* authTestDatabase;
		for (const name of names) {
			const id = idOf(state, name);
			yield* storeVerification(`reset-password:${name}-token`, id);
			yield* storeVerification(`email-verification-otp-${emailOf(name)}`, "123456:0");
			yield* storeVerification(`2fa-otp-${id}!`, "123456:0");
			yield* storeVerification(`change-email-otp-${id}:${emailOf(`${name}-new`)}`, "123456:0");
		}
	});
}

export function givesProjectsToBob(ending?: Effect.Effect<void, HandOverRefused>) {
	return configured(`the app gives a leaving person's projects to bob${ending === undefined ? "" : ", and that fails at its end"}`, {
		handOvers: projectsGoToBob(ending),
	});
}

export const deletesWithoutRoles = configured("the app deletes accounts without roles and without a hand-over", { roles: undefined });

export const sharedFlat = tables(
	"alice and bob live in one flat, and each added something to its list",
	["flatMembers"],
	`create table flats (id text primary key);
	create table flat_members (user_id text primary key references "user" (id) on delete cascade, flat_id text not null references flats (id) on delete cascade);
	create table flat_items (id integer primary key, flat_id text not null references flats (id) on delete cascade, added_by text references "user" (id) on delete set null,
		unique (id, flat_id));
	insert into flats values ('hill');
	insert into flat_members values (:alice, 'hill'), (:bob, 'hill');
	insert into flat_items values (1, 'hill', :alice), (2, 'hill', :bob)`,
);

export const flatLoans = tables(
	"the flat lends things, the migration keeps a loan when its borrower goes, and the model does not expect that",
	["flatLoans"],
	`create table flat_loans (id integer primary key, flat_id text not null references flats (id) on delete cascade,
		borrower_id text references "user" (id) on delete set null)`,
);
