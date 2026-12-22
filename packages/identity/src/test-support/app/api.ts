import { Effect, Option, Schema, Stream } from "effect";
import { HttpServerRequest } from "effect/http";
import { hasPermission, permission } from "@shivaedev/access/permission.ts";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { contract } from "@shivaedev/contract/contract.ts";
import { query, stream } from "@shivaedev/contract/operation.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import { Identity, OptionalIdentity, SessionUser, SessionUserWithProviderAccounts } from "#identity.ts";
import { Authenticated, AuthenticatedUser, AuthenticatedUserWithProviderAccounts, MaybeAuthenticated } from "#middleware.ts";

const ReadNotes = permission("notes.read");
export const Roles = roleSet(role("member", [ReadNotes]), role("guest", []));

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
	streams: [stream("follow", { reads: () => [], success: Schema.String })],
}).middleware(AuthenticatedUser);

const Linked = contract("linked", {
	queries: [
		query("accounts", {
			readPolicy: () => Effect.succeed(true),
			reads: () => [],
			success: Schema.Array(Schema.Union([Schema.String, Schema.Array(Seen)])),
		}),
	],
}).middleware(AuthenticatedUserWithProviderAccounts);

const Ids = contract("ids", {
	queries: [query("whoami", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Seen })],
}).middleware(Authenticated);

const Public = contract("public", {
	queries: [query("greeting", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.String })],
}).middleware(MaybeAuthenticated);

export const Api = Members.merge(Linked, Ids, Public);

const readAccounts = Effect.flatMap(SessionUserWithProviderAccounts, ({ providerAccounts }) => providerAccounts).pipe(
	Effect.map((accounts) => accounts.map((account) => ({ ...account }))),
	Effect.catch((error) => Effect.succeed(error._tag)),
);

export const handlers = {
	ids: rpcHandlers(Ids.application, { "ids.whoami": () => Effect.map(Identity, (identity) => ({ ...identity })) }),
	linked: rpcHandlers(Linked.application, { "linked.accounts": () => Effect.all([readAccounts, readAccounts, readAccounts]) }),
	members: rpcHandlers(Members.application, {
		"members.follow": () => Stream.concat(Stream.succeed("following"), Stream.never),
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

export const diagnostic = Effect.gen(function* () {
	const request = yield* HttpServerRequest.HttpServerRequest;
	const encoded = `Bearer ${encodeURIComponent(request.headers.authorization?.slice(7) ?? "")}`;
	yield* Effect.logInfo({ authorization: request.headers.authorization, detail: request.headers.authorization, encoded });
	yield* Effect.annotateCurrentSpan("detail", request.headers.authorization);
	yield* Effect.annotateCurrentSpan("encoded", encoded);
	return "diagnostic";
});
