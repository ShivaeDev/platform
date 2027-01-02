import { Context, Effect, Layer, Schema } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { Rpc, RpcGroup } from "effect/rpc";
import { SqlClient } from "effect/sql";
import { expectTypeOf } from "vitest";
import { Account } from "@shivaedev/identity/Account.ts";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { AccountDeletion } from "@shivaedev/identity/server/AccountDeletion.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { UserDirectory } from "@shivaedev/identity/server/UserDirectory.ts";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { appModules } from "#appModules.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { sessions } from "#test/club/sessions.ts";
import { Roles } from "#test/notes-app/access.ts";
import { plainApp } from "#test/plainApp.ts";
import { webHost } from "#webHost.ts";
import { workerHost } from "#workerHost.ts";

class Required extends Context.Service<Required, string>()("@shivaedev/server/web-host-test/Required") {}
class Outside extends Context.Service<Outside, string>()("@shivaedev/server/web-host-test/Outside") {}
class BuildFailure extends Schema.TaggedError<BuildFailure>()("WebBuildFailure", {}) {}
const group = RpcGroup.make(Rpc.make("read", { success: Schema.String })).middleware(MaybeAuthenticated);
const read = { group, handlers: rpcHandlers(group, { read: () => SqlClient.SqlClient.pipe(Effect.as("ready")) }), name: "read" };
const modules = appModules([read]);
const web = Effect.succeed({ sessions });
const servedApp = webHost({ ...plainApp, modules }, web);
expectTypeOf<Layer.Services<typeof servedApp>>().toEqualTypeOf<never>();
expectTypeOf<Layer.Error<typeof servedApp>>().not.toBeUnknown();

// The web options use what the database, the modules and preflight opened, and name whatever else they need.
const outside = webHost(
	{ ...plainApp, modules, preflight: Layer.effect(Required, Outside) },
	Effect.gen(function* () {
		yield* SqlClient.SqlClient;
		yield* Required;
		return yield* Effect.andThen(Effect.fail(new BuildFailure()), Effect.succeed({ sessions }));
	}),
);
expectTypeOf<Layer.Services<typeof outside>>().toEqualTypeOf<Outside>();
expectTypeOf<Extract<Layer.Error<typeof outside>, BuildFailure>>().toEqualTypeOf<BuildFailure>();

const routes = HttpRouter.add("GET", "/metadata", Required.pipe(Effect.map(HttpServerResponse.text)));
const withoutModules = webHost(plainApp, Effect.succeed({ routes, sessions }));
const withServices = webHost(plainApp, Effect.succeed({ routes, services: Layer.succeed(Required, "metadata"), sessions }));
expectTypeOf<Layer.Services<typeof withoutModules>>().toEqualTypeOf<Required>();
expectTypeOf<Layer.Services<typeof withServices>>().toEqualTypeOf<never>();

// @ts-expect-error An app says whose sessions decide who gets in.
webHost({ ...plainApp, modules }, Effect.succeed({}));

const open = RpcGroup.make(Rpc.make("rename", { success: Schema.Void }));
const renaming = appModules([{ group: open, handlers: rpcHandlers(open, { rename: () => Effect.void }), name: "renaming" }]);
// @ts-expect-error A module that says nothing about its callers would let a stranger rename.
webHost({ ...plainApp, modules: renaming }, web);

const Remind = defineQueue({ name: "remind", schema: Schema.Struct({}) });
const working = appModules([{ jobs: [Remind.handle(() => Required)], name: "working" }]);
// @ts-expect-error An app says where its jobs run.
webHost({ auth: plainApp.auth, database: {} }, web);
// @ts-expect-error An app has accounts.
webHost({ database: {}, jobs: { runIn: "web" } }, web);
const inWeb = webHost({ ...plainApp, jobs: { runIn: "web" }, modules: working } as const, web);
const inWorker = webHost({ ...plainApp, modules: working } as const, web);
expectTypeOf<Layer.Services<typeof inWeb>>().toEqualTypeOf<Required>();
expectTypeOf<Layer.Services<typeof inWorker>>().toEqualTypeOf<never>();
// @ts-expect-error An app whose jobs run in its web server has no worker to start.
workerHost({ ...plainApp, jobs: { runIn: "web" }, modules: working });

const reminding = Layer.effectDiscard(Remind.enqueue({}));
const unworked = webHost({ ...plainApp, modules: appModules([{ services: reminding }]) } as const, web);
const workedElsewhere = webHost(
	{ ...plainApp, modules: appModules([{ services: reminding }, { jobs: [Remind.handle(() => Effect.void)] }]) } as const,
	web,
);
expectTypeOf<Layer.Services<typeof unworked>>().toEqualTypeOf<"queue remind">();
expectTypeOf<Layer.Services<typeof workedElsewhere>>().toEqualTypeOf<never>();

const auth = defineAuth({ defaultRole: "member", options: {}, roles: Roles });
const mailing = appModules([{ jobs: [Remind.handle(() => UserDirectory)], name: "mailing" }]);
const mailingWorker = workerHost({ ...plainApp, auth, modules: mailing } as const);
const mailingWithoutRoles = workerHost({ ...plainApp, modules: mailing } as const);
expectTypeOf<Layer.Services<typeof mailingWorker>>().toEqualTypeOf<never>();
expectTypeOf<Layer.Services<typeof mailingWithoutRoles>>().toEqualTypeOf<UserDirectory>();

const described = { ...plainApp, auth };
const mounted = Effect.succeed({
	sessions: { ...sessions, accountDeletion: Layer.succeed(AccountDeletion, { delete: () => Effect.void, erase: () => Effect.void }) },
});
function handOver() {
	return Required;
}
const deleting = webHost({ ...described, modules: appModules([{ module: Account }]) }, mounted);
// Sessions that cannot delete an account leave the Users page and the account page without what they call.
const undeletable = webHost({ ...described, modules: appModules([{ module: Account }]) }, web);
const handingOver = webHost(
	{
		...described,
		modules: appModules([{ beforeAccountDeletion: handOver, module: Account, services: Layer.effect(Required, Outside) }]),
	},
	mounted,
);
// @ts-expect-error A hand-over needs a service that no registration provides.
appModules([{ beforeAccountDeletion: handOver, module: Account }]);
// @ts-expect-error A hand-over returns an Effect that nobody runs.
appModules([{ beforeAccountDeletion: () => Effect.succeed(Effect.void) }]);
// @ts-expect-error A hand-over returns a list of Effects that nobody runs.
appModules([{ beforeAccountDeletion: () => Effect.succeed([Effect.void]) }]);
// @ts-expect-error A hand-over leaves an Effect in an Option.
appModules([{ beforeAccountDeletion: () => Effect.succeedSome(Effect.void) }]);
// @ts-expect-error A hand-over returns a list in which only some entries are Effects.
appModules([{ beforeAccountDeletion: () => Effect.succeed([Effect.void, undefined]) }]);
// @ts-expect-error A worker has no sessions, and a hand-over runs there too.
appModules([{ beforeAccountDeletion: () => SessionPolicy }]);
appModules([{ beforeAccountDeletion: () => Effect.all([]) }]);
expectTypeOf<Layer.Services<typeof deleting>>().toEqualTypeOf<never>();
expectTypeOf<Layer.Services<typeof undeletable>>().toEqualTypeOf<AccountDeletion>();
expectTypeOf<Layer.Services<typeof handingOver>>().toEqualTypeOf<Outside>();
