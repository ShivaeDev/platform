import { Context, Effect, Layer, Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { appCommands } from "#adapters/appCommands.ts";
import { appModules } from "#appModules.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { sessions } from "#test/club/sessions.ts";
import { plainApp } from "#test/plainApp.ts";

class Outside extends Context.Service<Outside, string>()("@shivaedev/server/commands-test/Outside") {}
const group = RpcGroup.make(Rpc.make("read", { success: Schema.String })).middleware(MaybeAuthenticated);
const modules = appModules([{ group, handlers: rpcHandlers(group, { read: () => Effect.succeed("ready") }), name: "read" }]);
const Send = defineQueue({ name: "send", schema: Schema.Struct({}) });
const working = appModules([{ jobs: [Send.handle(() => Outside)], name: "working" }]);

// Each of these is what one import() of a main.ts gives.
function file<T>(exported: T) {
	return () => Promise.resolve(exported);
}
const withSessions = file({ web: Effect.succeed({ sessions }) });
const needsOutside = file({ web: Effect.as(Outside, { sessions }) });
// @ts-expect-error The mistake that the app has to read about.
type Misspelt = Outside["gone"];
declare const needsMisspelt: Effect.Effect<{ sessions: typeof sessions }, never, Misspelt>;
const mistaken = file({ web: needsMisspelt });
const small = file({ app: plainApp });
const reads = file({ app: { ...plainApp, modules } });
const works = file({ app: { ...plainApp, modules: working, preflight: Layer.succeed(Outside, "given") } });
const worksWithoutJobs = file({ app: { auth: plainApp.auth, database: {}, modules: working } });
const worksWithoutOutside = file({ app: { ...plainApp, modules: working } });
const checksOutside = file({ app: { ...plainApp, preflight: Layer.effectDiscard(Outside) } });
const seed = file({ seed: Effect.void });
const seedQueues = file({ seed: Send.enqueue({}) });
const seedNeedsOutside = file({ seed: Outside });

export function mainFiles() {
	appCommands({ app: reads, seed, web: withSessions });
	appCommands({ app: works, seed: seedQueues, web: withSessions });
	// The mistake is told where it is, and not once more here.
	appCommands({ app: reads, web: mistaken });
	// @ts-expect-error The web server needs a service that nothing provides.
	appCommands({ app: reads, web: needsOutside });
	// @ts-expect-error An app says where its jobs run.
	appCommands({ app: worksWithoutJobs, web: withSessions });
	// @ts-expect-error The worker needs a service that nothing provides.
	appCommands({ app: worksWithoutOutside, web: withSessions });
	// @ts-expect-error The preflight needs a service that nothing provides.
	appCommands({ app: checksOutside, web: withSessions });
	// @ts-expect-error An app without roles has no administrator.
	appCommands({ admin: "owner", app: small, web: withSessions });
	// @ts-expect-error The seed needs a service that nothing provides.
	appCommands({ app: small, seed: seedNeedsOutside, web: withSessions });
}
