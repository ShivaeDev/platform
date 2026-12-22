import type { BetterAuthOptions } from "better-auth";
import { ConfigProvider, Context, Effect, Layer, Logger, Ref } from "effect";
import { HttpRouter, HttpServer, HttpServerResponse } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { Migrator } from "effect/sql";
import { Sessions } from "@shivaedev/identity/Sessions.ts";
import { accountDeletion } from "@shivaedev/identity/server/better-auth/accountDeletion.ts";
import type { AuthDeclaration, RoleAuthDeclaration } from "@shivaedev/identity/server/better-auth/define.ts";
import { migrateBetterAuth } from "@shivaedev/identity/server/better-auth/migrate.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { betterAuthUserDirectory } from "@shivaedev/identity/server/better-auth/userDirectory.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { appHost } from "@shivaedev/server/appDatabase.ts";
import { AUTH_TEST_SECRET, signedInUser, storyAuth } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { JobsWithRetry } from "#JobsWithRetry.ts";
import { JobsPageWithRetry } from "#jobs/PageWithRetry.ts";
import { adminPages } from "#server/adminPages.ts";
import { RegisteredQueues } from "#server/RegisteredQueues.ts";
import { serveAdminPage } from "#server/serveAdminPage.ts";
import { SessionsPage } from "#sessions/Page.ts";
import type { Access } from "#test/Access.ts";
import { appAuth } from "#test/appAuth.ts";
import { Handover } from "#test/Handover.ts";
import { HandoverPage } from "#test/HandoverPage.ts";
import { Notes, notesTable } from "#test/Notes.ts";
import { postgresLayer } from "#test/postgresLayer.ts";
import { OpenTasks, Tasks } from "#test/Tasks.ts";
import { TasksPage } from "#test/TasksPage.ts";
import { type Member, TEAM } from "#test/team.ts";
import { Users } from "#Users.ts";
import { UsersPage } from "#users/Page.ts";

type Role = typeof Access.Role.Type;
export type AppAuth<TOptions extends BetterAuthOptions> = AuthDeclaration<TOptions> & RoleAuthDeclaration<Role, TOptions>;

const SESSION_END = new Date("2100-01-01T12:00:00Z");
const SIGNED_UP = new Date("2026-10-20T12:34:56Z");

const documents = HttpRouter.add("GET", "*", Effect.succeed(HttpServerResponse.html("the app")));

const application = Effect.fnUntraced(function* <TOptions extends BetterAuthOptions>(
	auth: AppAuth<TOptions>,
	tasks: Ref.Ref<readonly string[]>,
	queues: Layer.Layer<RegisteredQueues>,
) {
	yield* migrateBetterAuth(auth);
	const mounted = yield* betterAuthMount(auth).pipe(
		Effect.provide(memoryStore),
		Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "BETTER_AUTH_SECRET": AUTH_TEST_SECRET } }))),
	);
	const admin = adminPages(
		serveAdminPage(TasksPage, Tasks),
		serveAdminPage(HandoverPage, Handover),
		serveAdminPage(UsersPage, Users),
		serveAdminPage(SessionsPage, Sessions),
		serveAdminPage(JobsPageWithRetry, JobsWithRetry),
	);
	return {
		admin,
		config: { host: "127.0.0.1", port: 0 },
		group: admin.group,
		handlers: admin.handlers,
		routes: Layer.merge(mounted.routes, documents),
		services: Layer.mergeAll(
			betterAuthUserDirectory(auth),
			accountDeletion(auth).pipe(Layer.provide(memoryStore)),
			Layer.succeed(OpenTasks, tasks),
			Notes.layer,
			queues,
		),
		sessions: Layer.succeed(SessionPolicy, mounted.sessions),
	};
});

const jobsPageUnused = Layer.mock(RegisteredQueues, {});

export const startHost = Effect.fnUntraced(function* <TOptions extends BetterAuthOptions>(
	auth: AppAuth<TOptions>,
	queues: Layer.Layer<RegisteredQueues> = jobsPageUnused,
) {
	const database = yield* PostgresTestDatabase;
	const tasks = yield* Ref.make<readonly string[]>([]);
	const recorder = yield* logRecorder;
	const services = yield* Layer.build(
		appHost({
			application: application(auth, tasks, queues),
			config: { databaseUrl: database.url },
			migrations: { loader: Migrator.fromRecord({ "0001_notes": notesTable }), lockTimeout: "5 seconds" },
			postgresSettings: {},
		}).pipe(Layer.provide(Logger.layer([recorder.logger]))),
	);
	const { address } = Context.get(services, HttpServer.HttpServer);
	if (!NetAddress.isInetAddress(address)) {
		return yield* Effect.die("The admin host must listen on TCP");
	}
	const url = `http://127.0.0.1:${address.port}`;
	const signedIn = yield* storyAuth(auth, { origin: url });
	const { internalAdapter: accounts } = yield* Effect.promise(() => signedIn.$context);
	// The user list is ordered by id, so each person's id is their name. A story's clock starts at 1970 while Better Auth reads the wall clock, so no session may end by time.
	const join = Effect.fnUntraced(function* (name: string, role: Role) {
		const id = name.toLowerCase();
		const joined = yield* signedInUser(signedIn, { createdAt: SIGNED_UP, email: `${id}@app.test`, id, name, role });
		yield* Effect.promise(() => accounts.updateSession(joined.token, { expiresAt: SESSION_END }));
		return joined;
	});
	const team: Record<Member, Effect.Success<ReturnType<typeof join>>> = yield* Effect.all({
		Ada: join("Ada", TEAM.Ada),
		Audrey: join("Audrey", TEAM.Audrey),
		Bob: join("Bob", TEAM.Bob),
		Otto: join("Otto", TEAM.Otto),
	});
	return { accounts, join, logs: recorder.logs, tasks, team, url };
});

export type StartedHost = Effect.Success<ReturnType<typeof startHost>>;

// One host serves every story of a file, because these stories read the same team and leave it as it is.
export class AdminHost extends Context.Service<AdminHost, StartedHost>()("@shivaedev/admin/test/AdminHost") {
	static readonly layer = Layer.effect(AdminHost, startHost(appAuth)).pipe(Layer.provide(postgresLayer));
}
