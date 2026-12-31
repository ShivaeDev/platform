import { Context, Effect, Layer, Schema } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { Rpc, RpcGroup } from "effect/rpc";
import { SqlClient } from "effect/sql";
import { expectTypeOf } from "vitest";
import { Account } from "@shivaedev/identity/Account.ts";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { AccountDeletion } from "@shivaedev/identity/server/AccountDeletion.ts";
import type { AccountHandOver } from "@shivaedev/identity/server/AccountHandOvers.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { UserDirectory } from "@shivaedev/identity/server/UserDirectory.ts";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { appModules } from "#appModules.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { sessions } from "#test/defined-modules/sessions.ts";
import { Roles } from "#test/notes-app/access.ts";
import { webHost } from "#webHost.ts";
import { workerHost } from "#workerHost.ts";

class Required extends Context.Service<Required, string>()("@shivaedev/server/web-host-test/Required") {}
class Outside extends Context.Service<Outside, string>()("@shivaedev/server/web-host-test/Outside") {}
class BuildFailure extends Schema.TaggedError<BuildFailure>()("WebBuildFailure", {}) {}
const group = RpcGroup.make(Rpc.make("read", { success: Schema.String })).middleware(MaybeAuthenticated);
const read = { group, handlers: rpcHandlers(group, { read: () => SqlClient.SqlClient.pipe(Effect.as("ready")) }), name: "read" };
const modules = appModules([read]);
const servedApp = webHost({ database: {}, modules }, Effect.succeed({ sessions }));
expectTypeOf<Layer.Services<typeof servedApp>>().toEqualTypeOf<never>();
expectTypeOf<Layer.Error<typeof servedApp>>().not.toBeUnknown();

// The web options use what the database, the modules and preflight opened, and name whatever else they need.
const outside = webHost(
	{ database: {}, modules, preflight: Layer.effect(Required, Outside) },
	Effect.gen(function* () {
		yield* SqlClient.SqlClient;
		yield* Required;
		return yield* Effect.andThen(Effect.fail(new BuildFailure()), Effect.succeed({ sessions }));
	}),
);
expectTypeOf<Layer.Services<typeof outside>>().toEqualTypeOf<Outside>();
expectTypeOf<Extract<Layer.Error<typeof outside>, BuildFailure>>().toEqualTypeOf<BuildFailure>();

const routes = HttpRouter.add("GET", "/metadata", Required.pipe(Effect.map(HttpServerResponse.text)));
const withoutModules = webHost({ database: {} }, Effect.succeed({ routes }));
const withServices = webHost({ database: {} }, Effect.succeed({ routes, services: Layer.succeed(Required, "metadata") }));
expectTypeOf<Layer.Services<typeof withoutModules>>().toEqualTypeOf<Required>();
expectTypeOf<Layer.Services<typeof withServices>>().toEqualTypeOf<never>();

// @ts-expect-error An app that serves RPCs says whose sessions decide them, or that only this computer may call.
webHost({ database: {}, modules }, Effect.succeed({}));

const open = RpcGroup.make(Rpc.make("rename", { success: Schema.Void }));
const renaming = appModules([{ group: open, handlers: rpcHandlers(open, { rename: () => Effect.void }), name: "renaming" }]);
// @ts-expect-error A module that says nothing about its callers would let a stranger rename.
webHost({ database: {}, modules: renaming }, Effect.succeed({ sessions }));
webHost({ database: {}, modules: renaming }, Effect.succeed({ policy: "loopback" as const }));

const Remind = defineQueue({ name: "remind", schema: Schema.Struct({}) });
const working = appModules([{ jobs: [Remind.handle(() => Required)], name: "working" }]);
// @ts-expect-error A description without jobs would leave the jobs of its modules out.
webHost({ database: {}, modules: working }, Effect.succeed({}));
const inWeb = webHost({ database: {}, jobs: { runIn: "web" }, modules: working } as const, Effect.succeed({}));
const inWorker = webHost({ database: {}, jobs: { runIn: "worker" }, modules: working } as const, Effect.succeed({}));
expectTypeOf<Layer.Services<typeof inWeb>>().toEqualTypeOf<Required>();
expectTypeOf<Layer.Services<typeof inWorker>>().toEqualTypeOf<never>();
// @ts-expect-error An app whose jobs run in its web server has no worker to start.
workerHost({ database: {}, jobs: { runIn: "web" }, modules: working });

const reminding = Layer.effectDiscard(Remind.enqueue({}));
const unworked = webHost({ database: {}, jobs: { runIn: "worker" }, modules: appModules([{ services: reminding }]) } as const, Effect.succeed({}));
const workedElsewhere = webHost(
	{ database: {}, jobs: { runIn: "worker" }, modules: appModules([{ services: reminding }, { jobs: [Remind.handle(() => Effect.void)] }]) } as const,
	Effect.succeed({}),
);
expectTypeOf<Layer.Services<typeof unworked>>().toEqualTypeOf<"queue remind">();
expectTypeOf<Layer.Services<typeof workedElsewhere>>().toEqualTypeOf<never>();

const auth = defineAuth({ defaultRole: "member", options: {}, roles: Roles });
const mailing = appModules([{ jobs: [Remind.handle(() => UserDirectory)], name: "mailing" }]);
const mailingWorker = workerHost({ auth, database: {}, jobs: { runIn: "worker" }, modules: mailing } as const);
const mailingWithoutSignIn = workerHost({ database: {}, jobs: { runIn: "worker" }, modules: mailing } as const);
expectTypeOf<Layer.Services<typeof mailingWorker>>().toEqualTypeOf<never>();
expectTypeOf<Layer.Services<typeof mailingWithoutSignIn>>().toEqualTypeOf<UserDirectory>();

const described = { auth, database: {}, jobs: { runIn: "worker" } } as const;
const mounted = Effect.succeed({
	sessions: { ...sessions, accountDeletion: Layer.succeed(AccountDeletion, { delete: () => Effect.void, erase: () => Effect.void }) },
});
const Household = Context.Service<Required, AccountHandOver>("@shivaedev/server/web-host-test/Household");
const deleting = webHost({ ...described, modules: appModules([{ module: Account }]) }, mounted);
// Sessions that cannot delete an account leave the Users page and the account page without what they call.
const undeletable = webHost({ ...described, modules: appModules([{ module: Account }]) }, Effect.succeed({ sessions }));
const handingOver = webHost(
	{
		...described,
		modules: appModules([
			{ accountHandOver: Household, module: Account, services: Layer.effect(Household, Outside.pipe(Effect.as({ handOver: () => Effect.void }))) },
		]),
	},
	mounted,
);
const handOverMissing = webHost({ ...described, modules: appModules([{ accountHandOver: Household, module: Account }]) }, mounted);
expectTypeOf<Layer.Services<typeof deleting>>().toEqualTypeOf<never>();
expectTypeOf<Layer.Services<typeof undeletable>>().toEqualTypeOf<AccountDeletion>();
expectTypeOf<Layer.Services<typeof handingOver>>().toEqualTypeOf<Outside>();
expectTypeOf<Layer.Services<typeof handOverMissing>>().toEqualTypeOf<Required>();
