import { Effect, Layer, Option, Schema } from "effect";
import { HttpServerRequest } from "effect/http";
import { hasPermission } from "@shivaedev/access/permission.ts";
import { contract } from "@shivaedev/contract/contract.ts";
import { moduleHandlers } from "@shivaedev/contract/moduleHandlers.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import { Account } from "#Account.ts";
import { AccountPreferences } from "#AccountPreferences.ts";
import { Account as AccountClient } from "#generated/Account.ts";
import { AccountPreferences as AccountPreferencesClient } from "#generated/AccountPreferences.ts";
import { Sessions as SessionsClient } from "#generated/Sessions.ts";
import { Identity, OptionalIdentity, SessionUser, SessionUserWithProviderAccounts } from "#identity.ts";
import { Authenticated, AuthenticatedUser, AuthenticatedUserWithProviderAccounts, MaybeAuthenticated } from "#middleware.ts";
import { Sessions } from "#Sessions.ts";
import { permissionLayer } from "#server/permissionLayer.ts";
import { authenticatedLayer, authenticatedUserLayer, authenticatedUserWithProviderAccountsLayer, maybeAuthenticatedLayer } from "#server/session.ts";
import { SessionsPermission } from "#sessionPermissions.ts";
import { Doors, doorHandlers } from "#test/app/doors.ts";
import { BooksPermission, NotesPermission, ReadNotes } from "#test/app/roles.ts";

const Seen = Schema.Record(Schema.String, Schema.Unknown);

export const Members = contract("members", {
	queries: [
		query("note", {
			readPolicy: (_payload, viewer) => Effect.map(SessionUser, ({ permissions }) => Option.isSome(viewer) && hasPermission(permissions, ReadNotes)),
			reads: () => [],
			success: Schema.String,
		}),
		query("profile", {
			readPolicy: () => Effect.succeed(true),
			reads: () => [],
			success: Schema.Struct({ identity: Seen, user: Seen }),
		}),
	],
}).middleware(AuthenticatedUser);

const Linked = contract("linked", {
	queries: [
		query("accounts", {
			readPolicy: () => Effect.succeed(true),
			reads: () => [],
			success: Schema.Array(Schema.Union([Schema.String, Schema.Array(Seen)])),
		}),
		query("repositories", {
			readPolicy: () =>
				Effect.map(
					Effect.flatMap(SessionUserWithProviderAccounts, ({ providerAccounts }) => providerAccounts),
					(accounts) => accounts.length > 0,
				).pipe(Effect.orDie),
			reads: () => [],
			success: Schema.String,
		}),
	],
}).middleware(AuthenticatedUserWithProviderAccounts);

const Ids = contract("ids", {
	queries: [query("whoami", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Seen })],
}).middleware(Authenticated);

const Public = contract("public", {
	queries: [query("greeting", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.String })],
}).middleware(MaybeAuthenticated);

const App = Members.merge(Linked, Ids, Public, Doors);
// The host serves identity's modules themselves, and callers hold the contracts that a browser would.
export const ServedApi = App.merge(Account, AccountPreferences, Sessions);
export const Api = App.merge(AccountClient, AccountPreferencesClient, SessionsClient);

const readAccounts = Effect.flatMap(SessionUserWithProviderAccounts, ({ providerAccounts }) => providerAccounts).pipe(
	Effect.map((accounts) => accounts.map((account) => ({ ...account }))),
	Effect.catch((error) => Effect.succeed(error._tag)),
);

const applications = {
	ids: rpcHandlers(Ids.application, { "ids.whoami": () => Effect.map(Identity, (identity) => ({ ...identity })) }),
	linked: rpcHandlers(Linked.application, {
		"linked.accounts": () => Effect.all([readAccounts, readAccounts, readAccounts]),
		"linked.repositories": () => Effect.map(SessionUserWithProviderAccounts, ({ name }) => `the repositories of ${name}`),
	}),
	members: rpcHandlers(Members.application, {
		"members.note": () => Effect.map(SessionUser, ({ name, role: current }) => `${name}'s note for a ${current}`),
		"members.profile": () =>
			Effect.gen(function* () {
				yield* Effect.logInfo("handled");
				return { identity: { ...(yield* Identity) }, user: { ...(yield* SessionUser) } };
			}),
	}),
	public: rpcHandlers(Public.application, {
		"public.greeting": () => Effect.map(OptionalIdentity, (identity) => `hello ${Option.isNone(identity) ? "anonymous" : identity.value.id}`),
	}),
};

export const handlers = Layer.mergeAll(
	applications.ids.pipe(Layer.provideMerge(authenticatedLayer())),
	applications.linked.pipe(Layer.provideMerge(authenticatedUserWithProviderAccountsLayer())),
	Layer.mergeAll(applications.members, moduleHandlers(Account)).pipe(Layer.provideMerge(authenticatedUserLayer())),
	applications.public.pipe(Layer.provideMerge(maybeAuthenticatedLayer())),
	doorHandlers.books.pipe(Layer.provideMerge(permissionLayer(BooksPermission))),
	doorHandlers.desk,
	doorHandlers.notes.pipe(Layer.provideMerge(permissionLayer(NotesPermission))),
	doorHandlers.vault.pipe(Layer.provideMerge(permissionLayer(NotesPermission)), Layer.provideMerge(permissionLayer(BooksPermission))),
	moduleHandlers(AccountPreferences),
	moduleHandlers(Sessions).pipe(Layer.provideMerge(permissionLayer(SessionsPermission))),
);

export const diagnostic = Effect.gen(function* () {
	const request = yield* HttpServerRequest.HttpServerRequest;
	const encoded = `Bearer ${encodeURIComponent(request.headers.authorization?.slice(7) ?? "")}`;
	yield* Effect.logInfo({ authorization: request.headers.authorization, detail: request.headers.authorization, encoded });
	yield* Effect.annotateCurrentSpan("detail", request.headers.authorization);
	yield* Effect.annotateCurrentSpan("encoded", encoded);
	return "diagnostic";
});
