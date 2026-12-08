import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import { testUtils } from "better-auth/plugins";
import { Config, ConfigProvider, Context, Effect, Layer, Queue, Schema, type Scope } from "effect";
import { HttpRouter, HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import * as Reactivity from "effect/reactivity/Reactivity";
import type { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { readKeys } from "@shivaedev/changes/keys.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { signedInUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { AssignRoles } from "#roles.ts";
import { accountRoleSeed } from "#server/better-auth/adapters/accountRoleSeed.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { ProviderAccounts } from "#server/better-auth/allowedAccounts.ts";
import { assertBetterAuthSchema } from "#server/better-auth/assertSchema.ts";
import { defineAuth } from "#server/better-auth/define.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import type { AuthTableOptions } from "#server/better-auth/tables.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { hostRequestLimit } from "#test/hostRequestLimit.ts";
import { gitHubSignIn } from "#test/sign-in-policy/flows.ts";
import { userKeys } from "#users.ts";

const Access = roleSet(role("user", []), role("operator", []), role("admin", [AssignRoles]));
const Session = Schema.Struct({ user: Schema.Struct({ role: Schema.String }) });
export type SeedRole = typeof Access.Role.Type;
export type Person = "alice" | "bob";
const people = { alice: "1001", bob: "1002" };

export const accountRoleHost = Effect.fnUntraced(function* (mapping: AuthTableOptions = {}) {
	const env: Record<string, string | undefined> = {
		"AUTH_RATE_LIMIT_ENABLED": "false",
		"BETTER_AUTH_SECRET": "account-role-story-secret-at-least-32-characters",
	};
	const config = ConfigProvider.layer(ConfigProvider.fromEnvRecord(env));
	const options = {
		...mapping,
		database: yield* betterAuthDatabase(),
		logger: { disabled: true },
		plugins: [...(mapping.plugins ?? []), testUtils()],
		socialProviders: { github: { clientId: "story-client", clientSecret: "story-secret" } },
	};
	const auth = defineAuth({ defaultRole: "user", options, roles: Access });
	yield* migrateBetterAuth(auth);
	const base = yield* betterAuthMount(auth).pipe(Effect.provide(memoryStore)).pipe(Effect.provide(config));
	const baseApp = HttpRouter.toWebHandler(Layer.merge(base.routes, hostRequestLimit), { disableLogger: true });
	yield* Effect.addFinalizer(() => Effect.promise(() => baseApp.dispose()));
	const cookies = new Map<Person, string>();
	let baseUrl = "";
	let seededRole: SeedRole = "operator";
	let reactivity: Reactivity.Reactivity | undefined;
	let observed: Queue.Dequeue<readonly { readonly email: string; readonly role: string | null }[], SqlError | Schema.SchemaError> | undefined;
	const start = Effect.fnUntraced(function* () {
		const mount = betterAuthMount(auth, {
			roleSeed: accountRoleSeed(auth, seededRole, Config.schema(ProviderAccounts, "AUTH_OPERATOR_ACCOUNTS").pipe(Config.withDefault([]))),
		})
			.pipe(Effect.provide(memoryStore))
			.pipe(Effect.provide(config));
		// Server-only stories must not inherit the PostgreSQL kit's Reactivity service.
		const mounted = yield* reactivity === undefined
			? mount.pipe(
					Effect.updateContext((services: Context.Context<SqlClient.SqlClient | Scope.Scope>) => Context.omit(Reactivity.Reactivity)(services)),
				)
			: mount.pipe(Effect.provideService(Reactivity.Reactivity, reactivity));
		const context = yield* Layer.build(
			HttpRouter.serve(Layer.merge(mounted.routes, hostRequestLimit), { disableLogger: true }).pipe(
				Layer.provideMerge(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 })),
			),
		);
		const server = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
		if (!NetAddress.isInetAddress(server.address)) {
			return yield* Effect.die("Account role host needs a TCP listener");
		}
		baseUrl = `http://127.0.0.1:${server.address.port}`;
	});
	return {
		checkSchema: () => assertBetterAuthSchema({ defaultRole: "user", options }).pipe(Effect.as("matches")),
		configure: (entries: string | undefined, assignedRole: SeedRole = "operator") => {
			env.AUTH_OPERATOR_ACCOUNTS = entries;
			seededRole = assignedRole;
		},
		// Minted sessions isolate boot-time grants from OAuth registration.
		mint: (person: Person, storedRole: SeedRole = "user") =>
			Effect.gen(function* () {
				const session = yield* signedInUser(base.auth, {
					email: `${person}@github.test`,
					name: person,
					providerAccounts: [{ accountId: people[person], providerId: "github" }],
					role: storedRole,
				});
				cookies.set(person, session.headers.get("cookie") ?? "");
			}),
		observedStoredRoles: () => (observed === undefined ? Effect.die("No Users observer is registered") : Queue.take(observed)),
		observeUsers: () =>
			Effect.gen(function* () {
				reactivity = yield* Reactivity.make;
				const storage = yield* authTestDatabase;
				observed = yield* reactivity.query(readKeys([userKeys.list]), storage.userRoles);
			}),
		sessionRole: (person: Person) =>
			Effect.promise(async () => {
				const request = new Request(`${baseUrl || "http://localhost:3000"}/api/auth/get-session`, {
					headers: { cookie: cookies.get(person) ?? "" },
				});
				const response = await (baseUrl === "" ? baseApp.handler(request) : fetch(request));
				return Schema.decodeUnknownSync(Session)(await response.json()).user.role;
			}),
		signIn: (person: Person) =>
			Effect.promise(async () => {
				const result = await gitHubSignIn(baseUrl, people[person], "browser");
				if (!result.signedIn) {
					throw new Error(`${person} could not sign in: ${result.error}`);
				}
				cookies.set(person, result.cookie);
			}),
		start,
	};
});
