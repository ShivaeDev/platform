import { Effect, Option, Schema } from "effect";
import { contract } from "@shivaedev/contract/contract.ts";
import { command, query, stream } from "@shivaedev/contract/operation.ts";
import { signedIn, type Viewer } from "@shivaedev/contract/readPolicy.ts";
import { AuthenticatedUser, MaybeAuthenticated, RequestTracing } from "@shivaedev/identity/middleware.ts";
import { permissionReadPolicy } from "@shivaedev/identity/server/permissionReadPolicy.ts";
import { selfSubject } from "@shivaedev/identity/subject.ts";
import { OwnSignIn, ReadNotes } from "#test/notes-app/access.ts";
import { lists, notes, settings } from "#test/notes-app/tables.ts";

function ownNotes({ owner }: { readonly owner: string }, viewer: Option.Option<Viewer>) {
	return Effect.succeed(Option.exists(viewer, ({ id }) => id === owner));
}

// Every member's theme lives under one shared key, so each save reruns everybody's view of their own theme. The chosen theme has a key of its own.
export const Theme = contract("theme", {
	commands: [
		command("save", {
			invalidates: ({ theme }, _saved, viewer = Option.none()) => (Option.isSome(viewer) ? [settings.item("theme"), settings.item(theme)] : []),
			payload: { theme: Schema.String },
		}),
	],
	queries: [query("current", { payload: {}, readPolicy: signedIn, reads: () => [settings.item("theme")], success: Schema.String })],
})
	.middleware(RequestTracing)
	.middleware(OwnSignIn);

export const Notes = contract("notes", {
	commands: [command("write", { invalidates: ({ list }) => [notes.bucket.listId(list)], payload: { list: Schema.String, text: Schema.String } })],
	queries: [
		query("own", {
			payload: { owner: Schema.String },
			readPolicy: ownNotes,
			reads: ({ owner }) => [lists.bucket.owner(owner)],
			success: Schema.String,
		}),
		query("all", {
			readPolicy: permissionReadPolicy(ReadNotes.any),
			reads: () => [notes.list],
			success: Schema.String,
		}),
	],
	streams: [stream("download", { reads: () => [], success: Schema.String }), stream("follow", { reads: () => [], success: Schema.String })],
}).middleware(AuthenticatedUser);

export const Visits = contract("visits", {
	queries: [
		query("read", {
			payload: { together: Schema.Boolean },
			readPolicy: signedIn,
			reads: () => [],
			success: Schema.String,
		}),
	],
	subject: selfSubject,
});

export const Unguarded = contract("unguarded", {
	queries: [
		query("address", { payload: {}, readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.String }),
		query("everything", { payload: {}, readPolicy: signedIn, reads: () => [notes.list], success: Schema.String }),
	],
}).middleware(MaybeAuthenticated);

export const Api = Theme.merge(Notes, Visits, Unguarded);
