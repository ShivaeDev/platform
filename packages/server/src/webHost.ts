import { Effect, Layer, type Scope } from "effect";
import { type Rpc, RpcGroup } from "effect/rpc";
import type { ReadPolicyGuard } from "@shivaedev/contract/ReadPolicyGuard.ts";
import type { RpcsOf } from "@shivaedev/contract/RpcsOf.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { AppDescription, DescribedModules } from "#AppDescription.ts";
import type { AppJob } from "#AppJob.ts";
import { describedHost } from "#describedHost.ts";
import type { JobsDescribed, ModulesOf, ProcessErrors, ProcessServices, RunningErrors, RunningServices, Served } from "#describedProcess.ts";
import { hostTransport } from "#hostTransport.ts";
import type { LayerPart, Part } from "#ModuleLayer.ts";
import { phoneCounts } from "#phoneCounts.ts";
import type { ReadyPages } from "#readyPages.ts";
import { servedHost } from "#servedHost.ts";
import { unheldPermissions } from "#unheldPermissions.ts";
import type { WebOptions } from "#WebOptions.ts";
import type { WrongSetting } from "#WrongSetting.ts";

type Pages<TApp> = ReadyPages<Part<TApp, "auth">>;
type OwnRpcs<TApp> = RpcsOf<Extract<Part<ModulesOf<TApp>, "group">, RpcGroup.Any>>;
type Rpcs<TApp> = RpcsOf<Extract<Part<ModulesOf<TApp>, "group">, RpcGroup.Any> | Part<Pages<TApp>, "group">>;
type Handlers<TApp> = LayerPart<ModulesOf<TApp> | Pages<TApp>, "handlers">;
type WebServices<TApp, TWeb> = LayerPart<TWeb | Pages<TApp>, "services"> | LayerPart<Part<TWeb, "sessions">, "accountDeletion">;
type ServedApp<TApp, TWeb> = ReturnType<typeof servedHost<Rpcs<TApp>, Handlers<TApp>, WebServices<TApp, TWeb>, LayerPart<TWeb, "routes">>>;
type RunsJobs<TApp> = "web" extends Part<Part<TApp, "jobs">, "runIn"> ? TApp : never;

export type WebHost<TApp, TWeb, E, R> = Layer.Layer<
	Layer.Success<ServedApp<TApp, TWeb>> | Served<TApp>,
	E | Layer.Error<ServedApp<TApp, TWeb>> | ProcessErrors<TApp> | RunningErrors<RunsJobs<TApp>> | WrongSetting,
	| Exclude<Layer.Services<ServedApp<TApp, TWeb>>, Served<TApp>>
	| Exclude<R, Served<TApp> | Scope.Scope>
	| ProcessServices<TApp>
	| RunningServices<RunsJobs<TApp>>
>;

type OpenToAnyone<TRpc> =
	TRpc extends Rpc.Rpc<infer TTag, infer _TPayload, infer _TSuccess, infer _TError, infer TMiddleware, infer _TRequires>
		? [Exclude<TMiddleware, typeof ReadPolicyGuard>] extends [never]
			? TTag
			: never
		: never;
type Guarded<TApp> = [OpenToAnyone<OwnRpcs<TApp>>] extends [never]
	? unknown
	: { readonly "A module says who may call it, with a middleware or a subject. These calls are open to anyone": OpenToAnyone<OwnRpcs<TApp>> };

export function webHost<const TApp extends AppDescription, TWeb extends WebOptions, E, R>(
	app: TApp & JobsDescribed<TApp>,
	web: Effect.Effect<TWeb & Guarded<TApp>, E, R>,
): WebHost<TApp, TWeb, E, R>;
export function webHost(app: AppDescription, web: Effect.Effect<WebOptions, unknown, unknown>): Layer.Layer<never, unknown, unknown> {
	return describedHost(app, "web", ({ jobs, modules, sensitive }) =>
		Effect.gen(function* () {
			// The web options need the opened services, so an address or a proxy setting that refuses the start is read here first.
			yield* hostTransport({});
			if (app.jobs?.runIn === "worker") {
				yield* Effect.logInfo("The jobs of this app run in its worker, not in this process");
			}
			const served = Effect.gen(function* () {
				const { maxBodySize, services = Layer.empty, sessions, ...options } = yield* web;
				const pages = yield* pagesFor(app, modules, jobs);
				const groups: readonly RpcGroup.Any[] = [pages.group, modules.group];
				return servedHost(
					{
						...options,
						config: { maxBodySize },
						group: RpcGroup.make().merge(...groups),
						handlers: Layer.mergeAll(pages.handlers, modules.handlers),
						services: Layer.mergeAll(pages.services, services, sessions.accountDeletion ?? Layer.empty),
						sessions: Layer.succeed(SessionPolicy, sessions),
					},
					sensitive,
				);
			});
			return Layer.unwrap(served).pipe(Layer.provide(phoneCounts));
		}),
	);
}

const NO_PAGES = { group: RpcGroup.make(), handlers: Layer.empty, services: Layer.empty };

const pagesFor = Effect.fnUntraced(function* ({ auth }: AppDescription, modules: DescribedModules, jobs: readonly AppJob[]) {
	// Without roles nobody could hold a page's permission, and only an app with a sign-in has the optional Better Auth and pg-boss.
	if (auth?.roles === undefined) {
		return NO_PAGES;
	}
	const unheld = unheldPermissions(modules.group, auth.roles);
	if (unheld.length > 0) {
		return yield* Effect.die(new Error(`No role lists ${unheld.join(", ")}, so nobody can use what asks for it. Add each to a role in src/roles`));
	}
	return yield* (yield* Effect.promise(() => import("#readyPages.ts"))).readyPages(modules, jobs);
});
