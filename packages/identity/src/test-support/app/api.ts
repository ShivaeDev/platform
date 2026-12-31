import { DateTime, Effect, Layer, Option, Schema } from "effect";
import { HttpServerRequest } from "effect/http";
import { hasPermission } from "@shivaedev/access/permission.ts";
import { isAhead } from "@shivaedev/changes/isAhead.ts";
import { contract } from "@shivaedev/contract/contract.ts";
import { moduleHandlers } from "@shivaedev/contract/moduleHandlers.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import { Account } from "#Account.ts";
import { AccountPreferences } from "#AccountPreferences.ts";
import { Day } from "#day.ts";
import { Account as AccountClient } from "#generated/Account.ts";
import { AccountPreferences as AccountPreferencesClient } from "#generated/AccountPreferences.ts";
import { Sessions as SessionsClient } from "#generated/Sessions.ts";
import { CurrentSession, Identity, LinkedAccounts, OptionalIdentity, SessionUser } from "#identity.ts";
import { AuthenticatedUser, MaybeAuthenticated } from "#middleware.ts";
import { ManageSessions } from "#roles.ts";
import { Sessions } from "#Sessions.ts";
import { AccountClock } from "#server/account-clock/service.ts";
import { authenticatedUserLayer } from "#server/authenticatedUserLayer.ts";
import { maybeAuthenticatedLayer } from "#server/maybeAuthenticatedLayer.ts";
import { permissionLayer } from "#server/permissionLayer.ts";
import { Doors, doorHandlers } from "#test/app/doors.ts";
import { KeepBooks, ReadNotes } from "#test/app/roles.ts";

const Seen = Schema.Record(Schema.String, Schema.Unknown);

const OFFICE_CLOSES = DateTime.makeUnsafe("2026-11-04T18:00:00Z");
const OFFICE_OPENS_AGAIN = DateTime.makeUnsafe("2026-11-05T08:00:00Z");
const officeIsOpen = Effect.gen(function* () {
	return (yield* isAhead(OFFICE_CLOSES)) || !(yield* isAhead(OFFICE_OPENS_AGAIN));
});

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
			success: Schema.Struct({ identity: Seen, session: Schema.Option(Schema.String), user: Seen }),
		}),
		query("officeHours", { readPolicy: () => officeIsOpen, reads: () => [], success: Schema.String }),
		query("today", { readPolicy: () => Effect.succeed(true), success: Day }),
		query("dayOfEntry", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Day }),
		query("dayOfNow", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Day }),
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
					Effect.flatMap(LinkedAccounts, ({ list }) => list),
					(accounts) => accounts.length > 0,
				).pipe(Effect.orDie),
			reads: () => [],
			success: Schema.String,
		}),
	],
}).middleware(AuthenticatedUser);

const Public = contract("public", {
	queries: [query("greeting", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.String })],
}).middleware(MaybeAuthenticated);

const App = Members.merge(Linked, Public, Doors);
// The host serves identity's modules themselves, and callers hold the contracts that a browser would.
export const ServedApi = App.merge(Account, AccountPreferences, Sessions);
export const Api = App.merge(AccountClient, AccountPreferencesClient, SessionsClient);

const readAccounts = Effect.flatMap(LinkedAccounts, ({ list }) => list).pipe(
	Effect.map((accounts) => accounts.map((account) => ({ ...account }))),
	Effect.catch((error) => Effect.succeed(error._tag)),
);

const dayOfCaller = Effect.gen(function* () {
	return yield* (yield* AccountClock).today((yield* SessionUser).id);
}).pipe(Effect.orDie);

const dayOfEntry = Effect.gen(function* () {
	return yield* (yield* AccountClock).dayOfMoment((yield* SessionUser).id, DateTime.makeUnsafe("2026-11-01T12:00:00Z"));
}).pipe(Effect.orDie);

const dayOfNow = Effect.gen(function* () {
	return yield* (yield* AccountClock).dayOfMoment((yield* SessionUser).id, yield* DateTime.now);
}).pipe(Effect.orDie);

const applications = {
	linked: rpcHandlers(Linked.application, {
		"linked.accounts": () => Effect.all([readAccounts, readAccounts, readAccounts]),
		"linked.repositories": () => Effect.map(SessionUser, ({ name }) => `the repositories of ${name}`),
	}),
	members: rpcHandlers(Members.application, {
		"members.dayOfEntry": () => dayOfEntry,
		"members.dayOfNow": () => dayOfNow,
		"members.note": () => Effect.map(SessionUser, ({ name, role: current }) => `${name}'s note for a ${current}`),
		"members.officeHours": () => Effect.succeed("come in"),
		"members.profile": () =>
			Effect.gen(function* () {
				yield* Effect.logInfo("handled");
				return { identity: { ...(yield* Identity) }, session: yield* CurrentSession, user: { ...(yield* SessionUser) } };
			}),
		"members.today": () => dayOfCaller,
	}),
	public: rpcHandlers(Public.application, {
		"public.greeting": () => Effect.map(OptionalIdentity, (identity) => `hello ${Option.isNone(identity) ? "anonymous" : identity.value.id}`),
	}),
};

export const handlers = Layer.mergeAll(
	Layer.mergeAll(applications.linked, applications.members, moduleHandlers(Account)).pipe(Layer.provideMerge(authenticatedUserLayer())),
	applications.public.pipe(Layer.provideMerge(maybeAuthenticatedLayer())),
	doorHandlers.books.pipe(Layer.provideMerge(permissionLayer(KeepBooks))),
	doorHandlers.desk,
	doorHandlers.notes.pipe(Layer.provideMerge(permissionLayer(ReadNotes))),
	doorHandlers.vault.pipe(Layer.provideMerge(permissionLayer(ReadNotes)), Layer.provideMerge(permissionLayer(KeepBooks))),
	moduleHandlers(AccountPreferences),
	moduleHandlers(Sessions).pipe(Layer.provideMerge(permissionLayer(ManageSessions))),
);

export const diagnostic = Effect.gen(function* () {
	const request = yield* HttpServerRequest.HttpServerRequest;
	const encoded = `Bearer ${encodeURIComponent(request.headers.authorization?.slice(7) ?? "")}`;
	yield* Effect.logInfo({ authorization: request.headers.authorization, detail: request.headers.authorization, encoded });
	yield* Effect.annotateCurrentSpan("detail", request.headers.authorization);
	yield* Effect.annotateCurrentSpan("encoded", encoded);
	return "diagnostic";
});
