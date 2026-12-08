import { ConfigProvider, Effect, Layer, Logger, Option, References, Schema, Tracer } from "effect";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { Model } from "effect/schema";
import * as Socket from "effect/socket/Socket";
import { SqlClient, SqlSchema } from "effect/sql";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { SessionUserSchema } from "@shivaedev/identity/identity.ts";
import { accountDeletion } from "@shivaedev/identity/server/better-auth/accountDeletion.ts";
import { betterAuthDatabase } from "@shivaedev/identity/server/better-auth/adapters/database.ts";
import { migrateBetterAuth } from "@shivaedev/identity/server/better-auth/migrate.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import type { AuthTableOptions } from "@shivaedev/identity/server/better-auth/tables.ts";
import { betterAuthUserDirectory } from "@shivaedev/identity/server/better-auth/userDirectory.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { collectRepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { liveChannel, liveHost } from "@shivaedev/test-kits/contract/liveMemoryProtocol.ts";
import { signInAgain } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { rpcSocketHost } from "@shivaedev/test-story/server/rpcSocketHost.ts";
import { spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { adminRegistry } from "#registry.ts";
import { registerAdmin } from "#server/registerAdmin.ts";
import { Access } from "#test/Access.ts";
import { Users } from "#Users.ts";
import { UsersPage } from "#users/Page.ts";

export interface LogRecord {
	readonly annotations: Readonly<Record<string, unknown>>;
	readonly message: unknown;
}

class Note extends Model.Class<Note>("AdminUsersNote")({ id: Schema.Number, title: Schema.String, userId: owner(Schema.String) }) {}

const NoteOwner = Schema.Struct({ userId: Schema.String });

export const makeUsersEngine = Effect.fnUntraced(function* (mapping: AuthTableOptions = {}) {
	const sql = yield* SqlClient.SqlClient;
	const pool = yield* betterAuthDatabase();
	const authOptions = {
		...mapping,
		"baseURL": "http://localhost",
		database: pool,
		user: {
			...mapping.user,
			additionalFields: { role: { ...mapping.user?.additionalFields?.role, defaultValue: "user", input: false, type: "string" as const } },
		},
	};
	yield* migrateBetterAuth({ options: authOptions });
	const { auth } = yield* betterAuthMount({ options: authOptions }).pipe(
		Effect.provide(memoryStore),
		Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "BETTER_AUTH_SECRET": "admin-user-story-secret-at-least-32-characters" } }))),
	);
	const context = yield* Effect.promise(() => auth.$context);
	function register(id: string, role: typeof Access.Role.Type, createdAt?: Date) {
		return Effect.promise(() =>
			context.internalAdapter.createUser(
				{ ...(createdAt === undefined ? {} : { createdAt }), email: `${id}@app.test`, emailVerified: true, id, name: id, role },
				{ method: "admin" },
			),
		);
	}
	for (const [id, role] of [
		["alice", "owner"],
		["bob", "user"],
		["carol", "auditor"],
	] as const) {
		yield* register(id, role, new Date("2026-10-20T12:34:56Z"));
	}
	yield* sql`create table notes (id serial primary key, title text not null, "userId" text not null)`;
	for (const id of ["alice", "bob", "carol"]) {
		yield* sql`insert into notes (title, "userId") values (${`${id}'s note`}, ${id})`;
	}
	const models = yield* Layer.build(collectRepositoryModels);
	yield* makeRepository(Note, { tableName: "notes" }).pipe(Effect.provideContext(models));
	const logs: LogRecord[] = [];
	const { spans, tracer } = yield* spanRecorder;
	const logger = Logger.layer([
		Logger.make((options) => {
			logs.push({ annotations: options.fiber.getRef(References.CurrentLogAnnotations), message: options.message });
		}),
	]);
	const registration = registerAdmin(adminRegistry(UsersPage), { users: Users });
	// Every caller's transport shares one change channel, so a change made through one is pushed to the others.
	const channel = Layer.succeedContext(yield* Layer.build(liveChannel()));
	const host = yield* liveHost(
		registration.group,
		registration.handlers.pipe(
			Layer.provide(betterAuthUserDirectory({ options: authOptions, roles: Access })),
			Layer.provide(accountDeletion({ options: authOptions }).pipe(Layer.provide(memoryStore))),
			Layer.provide(Layer.succeed(SqlClient.SqlClient, sql)),
			Layer.provide(Layer.succeedContext(models)),
			Layer.provide(logger),
		),
		{ channel, protocol: "websocket" },
	);
	function currentUser(id: string) {
		return Effect.tryPromise(() => context.internalAdapter.findUserById(id)).pipe(
			Effect.flatMap(Schema.decodeUnknownEffect(SessionUserSchema)),
			Effect.map((user) => Option.some({ user })),
			Effect.mapError(() => new AuthUnavailable({ message: "Could not resolve session" })),
		);
	}
	function protocolAs(id: string) {
		return Effect.gen(function* () {
			const policy = { origin: () => true, provider: { get: () => currentUser(id) }, roles: Access };
			const served = yield* rpcSocketHost(host.group, host.handlers.pipe(Layer.provide(Layer.succeed(SessionPolicy, policy)))).pipe(
				Effect.provideService(Tracer.Tracer, tracer),
			);
			return RpcClient.layerProtocolSocket().pipe(
				Layer.provide([
					Socket.layerWebSocket(served.url.replace(/^http/u, "ws")).pipe(Layer.provide(Socket.layerWebSocketConstructorGlobal)),
					RpcSerialization.layerNdjson,
				]),
			);
		});
	}
	function clientAs(id: string) {
		return protocolAs(id).pipe(
			Effect.flatMap(Layer.build),
			Effect.flatMap((protocol) => RpcClient.make(UsersPage.contract).pipe(Effect.provideContext(protocol))),
		);
	}
	function setUsername(id: string, chosen: string) {
		return Effect.promise(() => context.internalAdapter.updateUser(id, { displayUsername: chosen, username: chosen.toLowerCase() }));
	}
	const noteOwners = SqlSchema.findAll({
		execute: () => sql`select "userId" from notes order by "userId"`,
		Request: Schema.Void,
		Result: NoteOwner,
	});
	// The story's test clock starts at the epoch, while Better Auth checks expiry against the wall clock.
	const signIn = Effect.fnUntraced(function* (id: string) {
		const { headers, token } = yield* signInAgain(auth, id);
		yield* Effect.promise(() => context.internalAdapter.updateSession(token, { expiresAt: new Date("2100-01-01T00:00:00Z") }));
		return headers;
	});
	function authenticates(headers: Headers) {
		return Effect.promise(() => auth.api.getSession({ headers })).pipe(Effect.map((session) => session !== null));
	}
	function deletePastTheApp(id: string) {
		return Effect.promise(() => context.internalAdapter.deleteUser(id));
	}
	return {
		answers: new Map<string, string>(),
		assignment: { finished: 0, started: 0 },
		authenticates,
		clientAs,
		deletePastTheApp,
		logs,
		noteOwners: Effect.map(noteOwners(undefined), (rows) => rows.map(({ userId }) => userId)),
		protocolAs,
		register,
		setUsername,
		signIn,
		spans,
	};
});

export const usersEngine = makeUsersEngine();
