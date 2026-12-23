import { Context, Effect, Layer, Schema } from "effect";
import { Digest, SecureRandom } from "effect/crypto";
import { Rpc, RpcGroup } from "effect/rpc";
import { Migrator, type SqlClient } from "effect/sql";
import { expectTypeOf } from "vitest";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import { ColumnKey } from "@shivaedev/sql/ColumnKey.ts";
import type { AppModule, RegisteredModule } from "#AppModule.ts";
import { appDatabase } from "#appDatabase.ts";
import { applicationServices } from "#applicationServices.ts";
import { appModules } from "#appModules.ts";
import type { DuplicateModuleQueue } from "#DuplicateModuleQueue.ts";
import { migrateApp } from "#migrateApp.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { Readings, readingsModule } from "#test/defined-modules/readings.ts";
import { coachingModule, coachingWithoutRule } from "#test/notes-app/journal.ts";
import { UseTools } from "#test/permissions.ts";
import { webHost } from "#webHost.ts";
import { workerHost } from "#workerHost.ts";

class Port extends Context.Service<Port, string>()("@shivaedev/server/test/modules/Port") {}
class Service extends Context.Service<Service, string>()("@shivaedev/server/test/modules/Service") {}
class Input extends Context.Service<Input, string>()("@shivaedev/server/test/modules/Input") {}
class BuildFailure extends Schema.TaggedError<BuildFailure>()("ModuleBuildFailure", {}) {}
const group = RpcGroup.make(Rpc.make("read", { success: Schema.String }));
const module = {
	group,
	handlers: rpcHandlers(group, { read: () => Service }),
	name: "example",
	services: Layer.effect(Service, Port),
} satisfies AppModule;
const loopback = Effect.succeed({ policy: "loopback" } as const);
const portFromInput = Layer.effect(Port, Input.pipe(Effect.flatMap(() => Effect.fail(new BuildFailure()))));
const incomplete = webHost({ database: {}, modules: appModules([module]) }, loopback);
const complete = webHost({ database: {}, modules: appModules([{ ...module, ports: Layer.succeed(Port, "default") }]) }, loopback);
const replaced = webHost({ database: {}, modules: appModules([module]), replacements: portFromInput }, loopback);
const migrated = webHost(
	{
		database: {},
		modules: appModules([
			{
				...module,
				migrations: {
					components: [
						{ apply: Input.pipe(Effect.flatMap(() => Effect.fail(new BuildFailure()))), name: "example", pending: Effect.succeed(undefined) },
					],
					loader: Input.pipe(Effect.as([])),
				},
				ports: Layer.succeed(Port, "default"),
			},
		]),
	},
	loopback,
);

expectTypeOf<Layer.Services<typeof incomplete>>().toEqualTypeOf<Port>();
expectTypeOf<Layer.Services<typeof complete>>().toEqualTypeOf<never>();
expectTypeOf<Layer.Services<typeof replaced>>().toEqualTypeOf<Input>();
expectTypeOf<Extract<Layer.Error<typeof replaced>, BuildFailure>>().toEqualTypeOf<BuildFailure>();
expectTypeOf<Layer.Services<typeof migrated>>().toEqualTypeOf<Input>();
expectTypeOf<Extract<Layer.Error<typeof migrated>, BuildFailure>>().toEqualTypeOf<BuildFailure>();

const workerModule = { ...module, services: Layer.empty, workers: Layer.effectDiscard(Port) };
const jobs = { client: Layer.empty, runIn: "worker" } as const;
const incompleteWorker = workerHost({ database: {}, jobs, modules: appModules([workerModule]) });
const completeWorker = workerHost({
	database: {},
	jobs,
	modules: appModules([{ ...workerModule, ports: Layer.succeed(Port, "default") }]),
});
const replacedWorker = workerHost({ database: {}, jobs, modules: appModules([workerModule]), replacements: portFromInput });

expectTypeOf<Layer.Services<typeof incompleteWorker>>().toEqualTypeOf<Port>();
expectTypeOf<Layer.Services<typeof completeWorker>>().toEqualTypeOf<never>();
expectTypeOf<Layer.Services<typeof replacedWorker>>().toEqualTypeOf<Input>();
expectTypeOf<Extract<Layer.Error<typeof replacedWorker>, BuildFailure>>().toEqualTypeOf<BuildFailure>();
expectTypeOf<Extract<Layer.Error<typeof incompleteWorker>, DuplicateModuleQueue>>().toEqualTypeOf<DuplicateModuleQueue>();

const unavailable = Effect.fail(new BuildFailure());
const failingMigrations = { components: [{ apply: unavailable, name: "storage", pending: unavailable }], loader: Migrator.fromRecord({}) };
const unmigratable = { database: {}, jobs, modules: appModules([{ migrations: failingMigrations, name: "storage" }]) } as const;
const failingDatabase = appDatabase({ migrations: failingMigrations, postgresSettings: {} });
const failingWeb = webHost(unmigratable, Effect.succeed({}));
const failingWorker = workerHost(unmigratable);
const failingMigration = migrateApp(unmigratable);

expectTypeOf<Extract<Layer.Error<typeof failingDatabase>, BuildFailure>>().toEqualTypeOf<BuildFailure>();
expectTypeOf<Extract<Layer.Error<typeof failingWeb>, BuildFailure>>().toEqualTypeOf<BuildFailure>();
expectTypeOf<Extract<Layer.Error<typeof failingWorker>, BuildFailure>>().toEqualTypeOf<BuildFailure>();
expectTypeOf<Extract<Effect.Error<typeof failingMigration>, BuildFailure>>().toEqualTypeOf<BuildFailure>();

const coached = webHost({ database: {}, modules: appModules([coachingModule]) }, loopback);
const coachedWithoutRule = webHost({ database: {}, modules: appModules([coachingWithoutRule]) }, loopback);

expectTypeOf<Layer.Services<typeof coached>>().toEqualTypeOf<never>();
expectTypeOf<Layer.Services<typeof coachedWithoutRule>>().toEqualTypeOf<"@shivaedev/server/test/notes-app/CoachDelegation">();

const definedModules = appModules([readingsModule]);

expectTypeOf<Layer.Services<Effect.Success<typeof definedModules>["handlers"]>>().toEqualTypeOf<SqlClient.SqlClient>();
expectTypeOf<
	Layer.Services<Effect.Success<ReturnType<typeof appModules<readonly [typeof coachingModule]>>>["handlers"]>
>().toEqualTypeOf<SqlClient.SqlClient>();

class Greeting extends Context.Service<Greeting, string>()("@shivaedev/server/test/modules/Greeting") {}
const Greetings = defineModule({
	middleware: AuthenticatedUser,
	name: "greetings",
	operations: [
		query("hello", {
			readPolicy: () => Effect.succeed(true),
			reads: () => [],
			*run() {
				const { name } = yield* SessionUser;
				return `${yield* Greeting}, ${name}`;
			},
		}),
	],
	wire: { hello: { rejections: {}, success: Schema.String } },
});
const greetings = { module: Greetings } satisfies AppModule;
const greetingPorts = { ...module, name: "greeting", ports: Layer.succeed(Greeting, "Hello") } satisfies AppModule;
const greetingPerRequest = { ...module, name: "greeting", requestServices: Layer.succeed(Greeting, "Hello") } satisfies AppModule;

expectTypeOf(appModules([greetings, greetingPorts])).not.toBeAny();
expectTypeOf(appModules([greetings, greetingPerRequest])).not.toBeAny();
expectTypeOf(appModules([readingsModule])).not.toBeAny();
expectTypeOf(appModules([coachingModule])).not.toBeAny();
// @ts-expect-error No registration provides Greeting, which the hello query yields.
expectTypeOf(appModules([greetings])).not.toBeAny();

const Tokens = defineModule({
	middleware: AuthenticatedUser,
	name: "tokens",
	operations: [
		query("issue", {
			readPolicy: () => Effect.succeed(true),
			reads: () => [],
			*run() {
				const bytes = yield* (yield* SecureRandom.SecureRandom).randomBytes(16);
				const digest = yield* (yield* Digest.Digest).digest(Digest.sha256, bytes);
				return `${Effect.isEffect(yield* ColumnKey)}:${digest.length}`;
			},
		}),
		query("greet", {
			readPolicy: () => Effect.succeed(true),
			reads: () => [],
			*run() {
				return `${yield* Greeting}, ${(yield* (yield* SecureRandom.SecureRandom).randomBytes(1)).length}`;
			},
		}),
	],
	wire: { greet: { rejections: {}, success: Schema.String }, issue: { rejections: {}, success: Schema.String } },
});
const tokens = { module: Tokens } satisfies AppModule;

expectTypeOf(appModules([tokens, greetingPorts])).not.toBeAny();
// @ts-expect-error No registration provides Greeting, which the greet query yields beside the host's SecureRandom.
expectTypeOf(appModules([tokens])).not.toBeAny();

const annotated: AppModule = readingsModule;
function registration(): AppModule {
	return readingsModule;
}
const registeredReadings: RegisteredModule = Readings;
const widenedModule = { ...readingsModule, module: registeredReadings } satisfies AppModule;

// @ts-expect-error The annotation drops Readings' services, so its generated handlers would claim to need nothing.
expectTypeOf(appModules([module, annotated])).not.toBeAny();
// @ts-expect-error The helper's return type drops Readings' services, so its generated handlers would claim to need nothing.
expectTypeOf(appModules([registration()])).not.toBeAny();
// @ts-expect-error RegisteredModule drops Readings' services, so its generated handlers would claim to need nothing.
expectTypeOf(appModules([widenedModule])).not.toBeAny();

expectTypeOf({
	// @ts-expect-error A defined module registers as `module:`, so the host serves its queries only through its generated handlers.
	group: Readings,
	handlers: Layer.empty,
	migrations: { loader: Migrator.fromRecord({}) },
	name: "notes",
} satisfies AppModule).not.toBeAny();

// @ts-expect-error The module already names itself, so a second name could disagree with it.
expectTypeOf({ module: Readings, name: "measurements" } satisfies AppModule).not.toBeAny();
// @ts-expect-error Nothing else names a group served by hand-written handlers.
expectTypeOf({ group, handlers: Layer.empty } satisfies AppModule).not.toBeAny();

const unmigrated = appModules([{ module: Readings } satisfies AppModule, module]);

expectTypeOf<Effect.Services<Effect.Success<typeof unmigrated>["migrations"]["loader"]>>().toEqualTypeOf<never>();

const Usage = defineModule({
	middleware: permissionMiddleware(UseTools),
	name: "admin.usage",
	operations: [
		query("read", {
			readPolicy: () => Effect.succeed(true),
			reads: () => [],
			*run() {
				return yield* Effect.succeed("usage");
			},
		}),
	],
	wire: { read: { rejections: {}, success: Schema.String } },
});
const usageReport = { admin: [Usage] } satisfies AppModule;
// @ts-expect-error Every signed-in person could open an admin page whose module checks no permission.
expectTypeOf(appModules([{ admin: [Greetings] } satisfies AppModule, greetingPorts])).not.toBeAny();
const reminders = { queues: [{ name: "reminders.send" }], workers: Layer.effectDiscard(Port) } satisfies AppModule;
const bareReadings = { migrations: { loader: Migrator.fromRecord({}) }, module: Readings } satisfies AppModule;
const withoutRpcs = appModules([usageReport, reminders, bareReadings, { name: "defaults", ports: Layer.succeed(Port, "default") }]);

expectTypeOf<Effect.Success<typeof withoutRpcs>["queues"][number]["name"]>().toEqualTypeOf<string>();
expectTypeOf<Layer.Services<Effect.Success<typeof withoutRpcs>["workers"]>>().toEqualTypeOf<Port>();
expectTypeOf<Layer.Services<Effect.Success<typeof withoutRpcs>["services"]>>().toEqualTypeOf<never>();

// @ts-expect-error A group without handlers would serve RPCs nothing answers.
expectTypeOf({ group, name: "example" } satisfies AppModule).not.toBeAny();
// @ts-expect-error A defined module's handlers come from its operations, so hand-written handlers beside it would be a second path.
expectTypeOf({ handlers: Layer.empty, module: Readings } satisfies AppModule).not.toBeAny();
// @ts-expect-error A registration serves a defined module or a group, never both.
expectTypeOf({ group, handlers: Layer.empty, module: Readings, name: "example" } satisfies AppModule).not.toBeAny();
// @ts-expect-error Handlers without a group answer RPCs no contract declares.
expectTypeOf({ handlers: Layer.empty, name: "example" } satisfies AppModule).not.toBeAny();

const greetingsFromApplication = { applicationServices: applicationServices<Greeting>(), module: Greetings } satisfies AppModule;

expectTypeOf(appModules([greetingsFromApplication])).not.toBeAny();
expectTypeOf<
	Layer.Services<Effect.Success<ReturnType<typeof appModules<readonly [typeof greetingsFromApplication]>>>["handlers"]>
>().toEqualTypeOf<Greeting>();
// @ts-expect-error Listing another service does not provide Greeting, which the hello query yields.
expectTypeOf(appModules([{ applicationServices: applicationServices<Port>(), module: Greetings } satisfies AppModule])).not.toBeAny();
