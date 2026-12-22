import { Effect, Option, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { hasPermission } from "@shivaedev/access/permission.ts";
import { contract } from "@shivaedev/contract/contract.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { permissionReadPolicy } from "@shivaedev/contract/permissionReadPolicy.ts";
import { signedIn, type Viewer } from "@shivaedev/contract/readPolicy.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { AuthenticatedUser, MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { selfSubject } from "@shivaedev/identity/subject.ts";
import { actsForAccount, OwnSignIn, ReadNotes } from "#test/notes-app/access.ts";
import { Ledger } from "#test/notes-app/Ledger.ts";
import { lists, notes, settings } from "#test/notes-app/tables.ts";
import { visitService } from "#test/notes-app/visit/service.ts";

function ownNotes({ owner }: { readonly owner: string }, viewer: Option.Option<Viewer>) {
	return Effect.succeed(Option.exists(viewer, ({ id }) => id === owner));
}

const witnessedOwnNotes = Effect.fnUntraced(function* ({ owner }: { readonly owner: string }, viewer: Option.Option<Viewer>) {
	const asking = Option.match(viewer, { onNone: () => "nobody", onSome: ({ id }) => id });
	(yield* Ledger).push(`the policy decided on ${owner}'s notes for ${asking}`);
	return asking === owner;
});

// Every member's theme lives under one shared key, so each save reruns everybody's view of their own theme. The chosen theme has a key of its own.
export const Theme = contract("theme", {
	commands: [
		command("save", {
			invalidates: ({ theme }, _saved, viewer = Option.none()) => (Option.isSome(viewer) ? [settings.item("theme"), settings.item(theme)] : []),
			payload: { theme: Schema.String },
		}),
	],
	keyScope: "session",
	queries: [query("current", { payload: {}, readPolicy: signedIn, reads: () => [settings.item("theme")], success: Schema.String })],
}).middleware(OwnSignIn);

export const Notes = contract("notes", {
	commands: [command("write", { invalidates: ({ list }) => [notes.bucket.listId(list)], payload: { list: Schema.String, text: Schema.String } })],
	queries: [
		query("own", {
			payload: { owner: Schema.String },
			readPolicy: ownNotes,
			reads: ({ owner }) => [lists.bucket.owner(owner)],
			serverReads: ({ owner }) =>
				SqlClient.SqlClient.use((sql) => sql<{ id: string }>`select id from lists where owner = ${owner}`).pipe(
					Effect.map((rows) => rows.map(({ id }) => notes.bucket.listId(id))),
					Effect.orDie,
				),
			success: Schema.String,
		}),
		query("all", {
			readPolicy: permissionReadPolicy(ReadNotes.any, (needed) => Effect.map(SessionUser, (user) => hasPermission(user.permissions, needed))),
			reads: () => [],
			readsCollections: [notes],
			success: Schema.String,
		}),
	],
}).middleware(AuthenticatedUser);

export const Published = contract("published", {
	queries: [query("own", { payload: { owner: Schema.String }, readPolicy: witnessedOwnNotes, reads: () => [notes.list], success: Schema.String })],
}).middleware(MaybeAuthenticated);

export const Visits = contract("visits", {
	queries: [
		query("read", {
			payload: { together: Schema.Boolean },
			readPolicy: () =>
				Effect.map(
					visitService.use((visit) => visit.read()),
					({ visitor }) => visitor !== "nobody",
				),
			reads: () => [],
			success: Schema.String,
		}),
	],
	subject: selfSubject,
});

export const Accounts = contract("accounts", {
	commands: [command("rename", { invalidates: () => [settings.item("titles")], payload: { title: Schema.String } })],
	queries: [query("title", { readPolicy: signedIn, reads: () => [settings.item("titles")], success: Schema.String })],
	subject: actsForAccount,
});

export const Unguarded = contract("unguarded", {
	queries: [query("everything", { payload: {}, readPolicy: signedIn, reads: () => [notes.list], success: Schema.String })],
});

export const Api = Theme.merge(Notes, Published, Visits, Accounts, Unguarded);
