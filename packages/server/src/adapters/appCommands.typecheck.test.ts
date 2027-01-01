import { Context, Effect, Layer, Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { appCommands } from "#adapters/appCommands.ts";
import { appModules } from "#appModules.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { sessions } from "#test/club/sessions.ts";

class Outside extends Context.Service<Outside, string>()("@shivaedev/server/commands-test/Outside") {}
const group = RpcGroup.make(Rpc.make("read", { success: Schema.String })).middleware(MaybeAuthenticated);
const modules = appModules([{ group, handlers: rpcHandlers(group, { read: () => Effect.succeed("ready") }), name: "read" }]);
const Send = defineQueue({ name: "send", schema: Schema.Struct({}) });
const working = appModules([{ jobs: [Send.handle(() => Outside)], name: "working" }]);
const jobs = { runIn: "worker" as const };

// Each of these is what one import() of a main.ts gives.
function file<T>(exported: T) {
	return () => Promise.resolve(exported);
}
const plain = file({ web: Effect.succeed({}) });
const withSessions = file({ web: Effect.succeed({ sessions }) });
const needsOutside = file({ web: Effect.as(Outside, { sessions }) });
const small = file({ app: { database: {} } });
const reads = file({ app: { database: {}, modules } });
const works = file({ app: { database: {}, jobs, modules: working, preflight: Layer.succeed(Outside, "given") } });
const worksWithoutJobs = file({ app: { database: {}, modules: working } });
const worksWithoutOutside = file({ app: { database: {}, jobs, modules: working } });
const checksOutside = file({ app: { database: {}, preflight: Layer.effectDiscard(Outside) } });
const seed = file({ seed: Effect.void });
const seedQueues = file({ seed: Send.enqueue({}) });
const seedNeedsOutside = file({ seed: Outside });

export function mainFiles() {
	appCommands({ app: reads, seed, web: withSessions });
	appCommands({ app: works, seed: seedQueues, web: plain });
	// @ts-expect-error The web server needs a service that nothing provides.
	appCommands({ app: reads, web: needsOutside });
	// @ts-expect-error Modules with jobs need the app to say where they run.
	appCommands({ app: worksWithoutJobs, web: plain });
	// @ts-expect-error Modules with RPCs need sessions.
	appCommands({ app: reads, web: plain });
	// @ts-expect-error The worker needs a service that nothing provides.
	appCommands({ app: worksWithoutOutside, web: plain });
	// @ts-expect-error The preflight needs a service that nothing provides.
	appCommands({ app: checksOutside, web: plain });
	// @ts-expect-error An app without roles has no administrator.
	appCommands({ admin: "owner", app: small, web: plain });
	// @ts-expect-error The seed needs a service that nothing provides.
	appCommands({ app: small, seed: seedNeedsOutside, web: plain });
}
