import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import type { BetterAuthOptions } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { Cause, ConfigProvider, Context, Effect, Layer, ManagedRuntime, Redacted } from "effect";
import { HttpServer } from "effect/http";
import { SqlClient } from "effect/sql";
import { betterAuthDatabase } from "@shivaedev/identity/server/better-auth/adapters/database.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { betterAuthOpenSessions } from "@shivaedev/identity/server/better-auth/openSessions.ts";
import { OpenSessions } from "@shivaedev/identity/server/OpenSessions.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { appDatabase } from "@shivaedev/server/appDatabase.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { webHost } from "@shivaedev/server/webHost.ts";
import { AUTH_TEST_SECRET, passwordUser, signedInUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { sessionLogin } from "@shivaedev/test-kits/identity/sessionCookie.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import type { NativeApp } from "#NativeApp.ts";
import { nativeOrigins } from "#nativeOrigins.ts";
import { migrations, NoteRepository, Notes, Push } from "#test/shell/notes.ts";
import { standInGoogle } from "#test/shell/standInGoogle.ts";

export const PASSWORD = "correct horse battery staple";

const options = {
	// Better Auth skips its origin check under test unless asked, and the host of a phone app lives by it.
	advanced: { disableOriginCheck: false },
	"baseURL": "http://127.0.0.1",
	emailAndPassword: { enabled: true },
	logger: { disabled: true },
	// Every person of a story signs in from one address, more often than the default limit lets through.
	rateLimit: { customRules: { "/**": false } },
} satisfies BetterAuthOptions;

const notesHandlers = Notes.application.toLayer({
	"notes.list": () =>
		Effect.gen(function* () {
			const rows = yield* NoteRepository;
			return (yield* rows.findMany({ orderBy: { direction: "asc", field: "id" } })).map(({ title }) => title);
		}).pipe(Effect.orDie),
});

export const openHost = Effect.fn("NativeStory.openHost")(function* (app: NativeApp) {
	const { url: databaseUrl } = yield* PostgresTestDatabase;
	let stories = 0;
	function person(name: string) {
		return { email: `${name}.${stories}@app.test`, name };
	}
	const pool = yield* betterAuthDatabase();
	yield* Effect.promise(async () => (await getMigrations({ ...options, database: pool })).runMigrations());
	const google = yield* standInGoogle(person);
	const auth = defineAuth({ nativeOrigins: nativeOrigins(app), options, providers: ["google"] });
	const mounted = yield* betterAuthMount(auth).pipe(
		Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { ...google.env, "BETTER_AUTH_SECRET": AUTH_TEST_SECRET } }))),
	);
	const recorder = yield* logRecorder;
	let earlierLogs = 0;
	const host = yield* Effect.acquireRelease(
		Effect.sync(() =>
			ManagedRuntime.make(
				webHost(
					{
						auth,
						database: {},
						jobs: { runIn: "worker" },
						modules: appModules([
							{ group: Notes, handlers: notesHandlers, migrations, name: "notes", services: NoteRepository.layer },
							Push.registration,
						]),
						replacements: Layer.succeed(JobsClientFactory, makePgBossTesting().clientFactory),
					},
					Effect.succeed({ routes: mounted.routes, sessions: mounted.sessions }),
				).pipe(
					Layer.provide(recorder.layer),
					Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "DATABASE_URL": Redacted.value(databaseUrl), "PORT": "0" } }))),
				),
			),
		),
		(runtime) => Effect.promise(() => runtime.dispose()),
	);
	const worker = yield* Effect.acquireRelease(
		Effect.sync(() =>
			ManagedRuntime.make(
				NoteRepository.layer.pipe(
					Layer.provideMerge(appDatabase({ config: { databaseUrl }, migrations: { ...migrations, mode: "check" }, postgresSettings: {} })),
					Layer.provide(NodeCrypto.layer),
				),
			),
		),
		(runtime) => Effect.promise(() => runtime.dispose()),
	);
	const { address } = yield* Effect.promise(() => host.runPromise(HttpServer.HttpServer));
	const url = HttpServer.formatAddress(address);
	return {
		beginsStory: Effect.suspend(() => {
			stories += 1;
			earlierLogs = recorder.logs.length;
			return Effect.promise(() =>
				worker.runPromise(
					Effect.flatMap(SqlClient.SqlClient, (sql) =>
						sql`delete from notes`.pipe(
							Effect.andThen(sql`delete from push_devices`),
							Effect.andThen(sql`delete from push_choices`),
							Effect.andThen(sql`insert into notes (title) values ('Buy milk')`),
						),
					),
				),
			);
		}),
		credentialFor: Effect.fnUntraced(function* (name: string) {
			const { cookies } = yield* signedInUser(mounted.auth, person(name));
			return sessionLogin(cookies);
		}),
		emailOf: (name: string) => person(name).email,
		notifiedPhones: (name: string) =>
			Effect.promise(async () => {
				const { internalAdapter } = await mounted.auth.$context;
				const found = await internalAdapter.findUserByEmail(person(name).email);
				return worker.runPromise(
					Effect.gen(function* () {
						const { isOpen } = yield* OpenSessions;
						const sql = yield* SqlClient.SqlClient;
						const phones = yield* sql<{
							readonly session: string;
							readonly token: string;
						}>`select session, token from push_devices where owner = ${found?.user.id ?? ""}`;
						return yield* Effect.filter(phones, ({ session }) => isOpen(session));
					}).pipe(Effect.provide(betterAuthOpenSessions(auth))),
				);
			}).pipe(Effect.map((phones) => phones.map(({ token }) => token))),
		register: (name: string) => passwordUser(mounted.auth, { ...person(name), password: PASSWORD }),
		reportedErrors: () =>
			recorder.logs
				.slice(earlierLogs)
				.filter(({ annotations }) => annotations["user.id"] !== undefined)
				.map(({ cause }) => {
					const error = Cause.squash(cause);
					return error instanceof Error ? error.message : String(error);
				}),
		revokeSessions: (name: string) =>
			Effect.promise(async () => {
				const { internalAdapter } = await mounted.auth.$context;
				const found = await internalAdapter.findUserByEmail(person(name).email);
				await internalAdapter.deleteUserSessions(found?.user.id ?? "");
			}),
		signsInAtGoogle: (page: string, name: string) => google.leadsBack(page, name, url),
		url,
		writeNote: (title: string) => Effect.promise(() => worker.runPromise(Effect.flatMap(NoteRepository, (rows) => rows.insertVoid({ title })))),
		writeNoteUnannounced: (title: string) =>
			Effect.promise(() =>
				worker.runPromise(Effect.flatMap(SqlClient.SqlClient, (sql) => Effect.asVoid(sql`insert into notes (title) values (${title})`))),
			),
	};
});

export type NotesServer = Effect.Success<ReturnType<typeof openHost>>;

export class SharedHost extends Context.Service<SharedHost, NotesServer>()("@shivaedev/native/test-support/SharedHost") {}
