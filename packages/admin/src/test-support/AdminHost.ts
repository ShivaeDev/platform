import { ConfigProvider, Context, Effect, Layer, Ref } from "effect";
import { HttpRouter, HttpServer, HttpServerResponse } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { Migrator } from "effect/sql";
import { accountDeletion } from "@shivaedev/identity/server/better-auth/accountDeletion.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { migrateBetterAuth } from "@shivaedev/identity/server/better-auth/migrate.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { betterAuthUserDirectory } from "@shivaedev/identity/server/better-auth/userDirectory.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { appHost } from "@shivaedev/server/appDatabase.ts";
import { AUTH_TEST_SECRET, signedInUser, storyAuth } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { adminPages } from "#server/adminPages.ts";
import { serveAdminPage } from "#server/serveAdminPage.ts";
import { Access } from "#test/Access.ts";
import { Handover } from "#test/Handover.ts";
import { HandoverPage } from "#test/HandoverPage.ts";
import { postgresLayer } from "#test/jobsEngine.ts";
import { OpenTasks, Tasks } from "#test/Tasks.ts";
import { TasksPage } from "#test/TasksPage.ts";
import { type Member, TEAM } from "#test/team.ts";
import { Users } from "#Users.ts";
import { UsersPage } from "#users/Page.ts";

const auth = defineAuth({ defaultRole: "user", options: { emailAndPassword: { enabled: true }, logger: { disabled: true } }, roles: Access });

// The application's own catch-all serves every document, as a single-page app's does; the host puts the admin guard in front of it.
const documents = HttpRouter.add("GET", "*", Effect.succeed(HttpServerResponse.html("the app")));

const application = Effect.fnUntraced(function* (tasks: Ref.Ref<readonly string[]>) {
	yield* migrateBetterAuth(auth);
	const mounted = yield* betterAuthMount(auth).pipe(
		Effect.provide(memoryStore),
		Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "BETTER_AUTH_SECRET": AUTH_TEST_SECRET } }))),
	);
	const admin = adminPages(serveAdminPage(TasksPage, Tasks), serveAdminPage(HandoverPage, Handover), serveAdminPage(UsersPage, Users));
	return {
		admin,
		config: { host: "127.0.0.1", port: 0 },
		group: admin.group,
		handlers: admin.handlers,
		routes: Layer.merge(mounted.routes, documents),
		services: Layer.mergeAll(betterAuthUserDirectory(auth), accountDeletion(auth).pipe(Layer.provide(memoryStore)), Layer.succeed(OpenTasks, tasks)),
		sessions: Layer.succeed(SessionPolicy, mounted.sessions),
	};
});

const startHost = Effect.gen(function* () {
	const database = yield* PostgresTestDatabase;
	const tasks = yield* Ref.make<readonly string[]>([]);
	const services = yield* Layer.build(
		appHost({
			application: application(tasks),
			config: { databaseUrl: database.url },
			migrations: { loader: Migrator.fromRecord({}), lockTimeout: "5 seconds" },
			postgresSettings: {},
		}),
	);
	const { address } = Context.get(services, HttpServer.HttpServer);
	if (!NetAddress.isInetAddress(address)) {
		return yield* Effect.die("The admin host must listen on TCP");
	}
	const url = `http://127.0.0.1:${address.port}`;
	const signedIn = yield* storyAuth(auth, { origin: url });
	function join(name: Member) {
		return Effect.map(signedInUser(signedIn, { email: `${name.toLowerCase()}@app.test`, name, role: TEAM[name] }), ({ cookies }) => cookies);
	}
	return { cookies: yield* Effect.all({ Ada: join("Ada"), Audrey: join("Audrey"), Bob: join("Bob"), Otto: join("Otto") }), tasks, url };
});

// One host serves every story of a file, because these stories read the same team and leave it as it is.
export class AdminHost extends Context.Service<AdminHost, Effect.Success<typeof startHost>>()("@shivaedev/admin/test/AdminHost") {
	static readonly layer = Layer.effect(AdminHost, startHost).pipe(Layer.provide(postgresLayer));
}
