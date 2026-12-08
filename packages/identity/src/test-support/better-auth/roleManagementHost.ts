import { admin, testUtils } from "better-auth/plugins";
import { ConfigProvider, Effect, Layer, Schema } from "effect";
import { FetchHttpClient, HttpRouter } from "effect/http";
import * as Reactivity from "effect/reactivity/Reactivity";
import { RpcClient, RpcSerialization, RpcServer } from "effect/rpc";
import { SqlClient } from "effect/sql";
import { role as declareRole } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { ReadUsers } from "@shivaedev/admin/permissions.ts";
import { adminRegistry } from "@shivaedev/admin/registry.ts";
import { registerAdmin } from "@shivaedev/admin/server/registerAdmin.ts";
import { Users } from "@shivaedev/admin/Users.ts";
import { UsersPage } from "@shivaedev/admin/users/Page.ts";
import { liveServerLayer } from "@shivaedev/contract/live-server/layer.ts";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { hostChanges } from "@shivaedev/server/hostChanges.ts";
import { signedInUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { AssignRoles } from "#roles.ts";
import { accountDeletion } from "#server/better-auth/accountDeletion.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { assignRole } from "#server/better-auth/assignRole.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { betterAuthUserDirectory } from "#server/better-auth/userDirectory.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import { hostRequestLimit } from "#test/hostRequestLimit.ts";

const Access = roleSet(declareRole("user", []), declareRole("admin", [ReadUsers, AssignRoles]), declareRole("delegate", [ReadUsers, AssignRoles]));
const ORIGIN = "http://localhost";
const Session = Schema.Struct({ user: Schema.Struct({ role: Schema.String }) });
export type ManagedRole = typeof Access.Role.Type;
export type Person = "alice" | "bob";
export type RoleActor = Person | "visitor";

export const roleManagementHost = Effect.fnUntraced(function* () {
	const pool = yield* betterAuthDatabase();
	const options = {
		"baseURL": ORIGIN,
		database: pool,
		disabledPaths: ["/update-user"],
		logger: { disabled: true },
		plugins: [admin(), testUtils()],
		session: { cookieCache: { enabled: false } },
	};
	yield* migrateBetterAuth({ defaultRole: "user", options });
	const mounted = yield* betterAuthMount({ defaultRole: "user", options, roles: Access })
		.pipe(Effect.provide(memoryStore))
		.pipe(
			Effect.provide(
				ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "BETTER_AUTH_SECRET": "role-management-story-secret-at-least-32-characters" } })),
			),
		);
	// Minted sessions start the story after registration and sign-in.
	const alice = yield* signedInUser(mounted.auth, { email: "alice@roles.test", name: "alice", role: "admin" });
	const bob = yield* signedInUser(mounted.auth, { email: "bob@roles.test", name: "bob", role: "user" });
	const accounts = { alice, bob };
	const sql = yield* SqlClient.SqlClient;
	const live = yield* LiveServer.pipe(Effect.provide(liveServerLayer));
	const registration = registerAdmin(adminRegistry(UsersPage), { users: Users });
	const handlers = hostChanges(registration.group)
		.pipe(Layer.provideMerge(registration.handlers))
		.pipe(
			Layer.provide(betterAuthUserDirectory({ roles: Access })),
			Layer.provide(accountDeletion({ options }).pipe(Layer.provide(memoryStore))),
			Layer.provide([Layer.succeed(LiveServer, live), Layer.succeed(SqlClient.SqlClient, sql), Reactivity.layer]),
		);
	const rpcRoutes = RpcServer.layerHttp({ group: registration.group, path: "/rpc", protocol: "http" }).pipe(
		Layer.provide([handlers, RpcSerialization.layerJson]),
		Layer.provide(Layer.succeed(SessionPolicy, { ...mounted.sessions, origin: () => true })),
	);
	const app = HttpRouter.toWebHandler(Layer.mergeAll(mounted.routes, rpcRoutes, hostRequestLimit), { disableLogger: true });
	yield* Effect.addFinalizer(() => Effect.promise(() => app.dispose()));
	function client() {
		const protocol = RpcClient.layerProtocolHttp({ url: `${ORIGIN}/rpc` }).pipe(
			Layer.provide([FetchHttpClient.layer, RpcSerialization.layerJson]),
			Layer.provide(
				Layer.succeed(FetchHttpClient.Fetch, (input, init) => {
					const request = new Request(input, init);
					request.headers.set("cookie", alice.headers.get("cookie") ?? "");
					return app.handler(request);
				}),
			),
		);
		return RpcClient.make(UsersPage.contract).pipe(Effect.provide(protocol));
	}
	return {
		changeOnUsersPage: (person: Person, role: ManagedRole) =>
			Effect.flatMap(client(), (rpc) => rpc["admin.users.changeRole"]({ role, userId: accounts[person].user.id })),
		request: (actor: RoleActor, path: string, body: object) =>
			Effect.promise(() =>
				app.handler(
					new Request(`${ORIGIN}/api/auth${path}`, {
						body: JSON.stringify(body),
						headers: {
							"content-type": "application/json",
							cookie: actor === "visitor" ? "" : (accounts[actor].headers.get("cookie") ?? ""),
							origin: ORIGIN,
						},
						method: "POST",
					}),
				),
			),
		rolesOnUsersPage: () =>
			Effect.flatMap(client(), (rpc) => rpc["admin.users.list"]({ limit: 100 })).pipe(
				Effect.map(({ users }) => Object.fromEntries(users.map(({ name, role }) => [name, role]))),
			),
		seedRole: (person: Person, role: ManagedRole) =>
			assignRole({ roles: Access }, accounts[person].user.id, role).pipe(
				Effect.map((changed) => (changed ? "assigned" : "unchanged")),
				Effect.catchTag("LastRoleAssigner", () => Effect.succeed("last role assigner")),
			),
		sessionRole: (person: Person) =>
			Effect.promise(async () => {
				const response = await app.handler(new Request(`${ORIGIN}/api/auth/get-session`, { headers: accounts[person].headers }));
				return Schema.decodeUnknownSync(Session)(await response.json()).user.role;
			}),
		userId: (person: Person) => accounts[person].user.id,
	};
});
