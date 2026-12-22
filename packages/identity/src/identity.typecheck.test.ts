import { Effect, Layer, Option, Schema } from "effect";
import { Headers } from "effect/http";
import { Rpc, RpcGroup, RpcTest } from "effect/rpc";
import { expectTypeOf } from "vitest";
import type { MissingReadPolicy, QueryReadDenied } from "@shivaedev/contract/readPolicyErrors.ts";
import { AuthUnavailable, type Forbidden, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import { Identity, type ProviderAccountValue, SessionUser, SessionUserWithProviderAccounts } from "#identity.ts";
import { Authenticated, AuthenticatedUser, AuthenticatedUserWithProviderAccounts } from "#middleware.ts";
import { permissionMiddleware } from "#permissionMiddleware.ts";
import type { betterAuthMount } from "#server/better-auth/mount.ts";
import { permissionLayer } from "#server/permissionLayer.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import { authenticatedUserLayer, authenticatedUserWithProviderAccountsLayer } from "#server/session.ts";
import { KeepBooks, ReadNotes, Roles } from "#test/app/roles.ts";

const Profile = RpcGroup.make(Rpc.make("Whoami", { success: Schema.String })).middleware(AuthenticatedUser);
const handlers: Layer.Layer<never> = Profile.toLayer({
	Whoami: () => Effect.map(Effect.all([Identity, SessionUser]), ([identity, user]) => `${identity.id} ${user.name} ${user.email}`),
});
const IdOnly = RpcGroup.make(Rpc.make("Whoami", { success: Schema.String })).middleware(Authenticated);
// @ts-expect-error The id-only middleware does not provide a profile.
const missing: Layer.Layer<never> = IdOnly.toLayer({
	Whoami: () => Effect.map(SessionUser, (user) => user.email),
});
void missing;

const AdminTools = Rpc.make("AdminTools", { success: Schema.String });
const adminHandlers: Layer.Layer<never> = rpcHandlers(RpcGroup.make(AdminTools.middleware(permissionMiddleware(ReadNotes))), {
	AdminTools: () => Effect.map(SessionUser, (user) => user.email),
});
const ownerHandlers: Layer.Layer<never> = rpcHandlers(RpcGroup.make(AdminTools.middleware(permissionMiddleware(KeepBooks))), {
	AdminTools: () => Effect.map(SessionUser, (user) => user.email),
});
// @ts-expect-error Role checks run in middleware, so an RPC without it has no profile to read.
const unguardedAdmin: Layer.Layer<never> = rpcHandlers(RpcGroup.make(AdminTools), {
	AdminTools: () => Effect.map(SessionUser, (user) => user.email),
});
void [adminHandlers, ownerHandlers, unguardedAdmin];
const adminPolicy = {
	origin: () => true,
	provider: {
		get: () => Effect.succeed(Option.some({ user: { email: "a@example.test", emailVerified: true, id: "a", name: "A" } })),
	},
	roles: Roles,
};
Effect.gen(function* () {
	const client = yield* RpcTest.makeClient(RpcGroup.make(AdminTools.middleware(permissionMiddleware(ReadNotes))));
	const failure = yield* Effect.flip(client.AdminTools());
	expectTypeOf(failure).toEqualTypeOf<Unauthorized | AuthUnavailable | Forbidden | MissingReadPolicy | QueryReadDenied>();
}).pipe(
	Effect.provide(adminHandlers),
	Effect.provide(permissionLayer(ReadNotes).pipe(Layer.provide(Layer.succeed(SessionPolicy, adminPolicy)))),
	Effect.scoped,
);
permissionLayer(KeepBooks);

authenticatedUserLayer();
Effect.gen(function* () {
	const client = yield* RpcTest.makeClient(Profile);
	const failure = yield* Effect.flip(client.Whoami());
	expectTypeOf(failure).toEqualTypeOf<Unauthorized | AuthUnavailable | Forbidden | MissingReadPolicy | QueryReadDenied>();
}).pipe(Effect.provide(handlers), Effect.scoped);

declare const mounted: Effect.Success<ReturnType<typeof betterAuthMount>>;
authenticatedUserWithProviderAccountsLayer();
Effect.gen(function* () {
	const accountSession = yield* mounted.sessions.provider.get(Headers.empty);
	if (Option.isSome(accountSession)) {
		expectTypeOf(accountSession.value.user.providerAccounts).toEqualTypeOf<
			Effect.Effect<readonly ProviderAccountValue[], AuthUnavailable | Unauthorized>
		>();
	}
	const user = yield* SessionUser;
	// @ts-expect-error The base session profile has no provider accounts.
	void user.providerAccounts;
});

const Api = RpcGroup.make(
	Rpc.make("Accounts", {
		error: Schema.Union([AuthUnavailable, Unauthorized]),
		success: Schema.Array(Schema.Struct({ accountId: Schema.String, providerId: Schema.String })),
	}),
);
const readAccounts = Effect.fnUntraced(function* () {
	const user = yield* SessionUserWithProviderAccounts;
	return yield* user.providerAccounts;
});
const provided: Layer.Layer<never> = Api.middleware(AuthenticatedUserWithProviderAccounts).toLayer({ Accounts: readAccounts });
// @ts-expect-error Base profile middleware cannot supply the accounts-capable user service.
const missingAccounts: Layer.Layer<never> = Api.middleware(AuthenticatedUser).toLayer({ Accounts: readAccounts });
void [provided, missingAccounts];
