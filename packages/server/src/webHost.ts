import { Effect, Layer, Predicate, type Scope } from "effect";
import { type Rpc, RpcGroup } from "effect/rpc";
import type { ReadPolicyGuard } from "@shivaedev/contract/ReadPolicyGuard.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { AppDescription, DescribedModules } from "#AppDescription.ts";
import { servedHost } from "#appHostHttp.ts";
import { announcedRelease } from "#appRelease.ts";
import { describedDatabase } from "#describedDatabase.ts";
import type { LayerPart, ModulesOf, Part, ProcessErrors, ProcessServices, RunningErrors, RunningServices, Served } from "#describedProcess.ts";
import { describedModules, describedServices } from "#describedServices.ts";
import { errorLines } from "#errorLines.ts";
import { hostModels } from "#HostModels.ts";
import { hostCrypto } from "#hostCrypto.ts";
import type { HostRouteRequirements } from "#hostOptions.ts";
import { hostPreflight } from "#hostPreflight.ts";
import { hostSensitiveKeys } from "#hostSensitiveKeys.ts";
import { hostTransport } from "#hostTransport.ts";
import { phoneCounts } from "#phoneCounts.ts";
import type { ReadyPages } from "#readyPages.ts";
import { redactedHost } from "#redactedHost.ts";
import { waitingUses } from "#WaitingUses.ts";
import type { WebOptions } from "#WebOptions.ts";
import type { WrongSetting } from "#WrongSetting.ts";

type Pages<TApp, TWeb> = [Sessions<TWeb>] extends [never] ? never : ReadyPages<Part<TApp, "auth">>;
type Rpcs<TApp, TWeb = never> = RpcGroup.Rpcs<Extract<Part<ModulesOf<TApp>, "group">, RpcGroup.Any> | Part<Pages<TApp, TWeb>, "group">>;
type Handlers<TApp, TWeb> = LayerPart<ModulesOf<TApp> | Pages<TApp, TWeb>, "handlers">;
type WebServices<TApp, TWeb> = LayerPart<TWeb | Pages<TApp, TWeb>, "services"> | LayerPart<Part<TWeb, "sessions">, "accountDeletion">;
type Routes<TWeb> = LayerPart<TWeb, "routes">;
type Sessions<TWeb> = [Part<TWeb, "sessions">] extends [never] ? never : SessionPolicy;
type ServedApp<TApp, TWeb> = ReturnType<
	typeof servedHost<
		Rpcs<TApp, TWeb>,
		Layer.Success<Handlers<TApp, TWeb>>,
		Layer.Error<Handlers<TApp, TWeb>>,
		Layer.Services<Handlers<TApp, TWeb>>,
		Layer.Success<WebServices<TApp, TWeb>>,
		Layer.Error<WebServices<TApp, TWeb>>,
		Layer.Services<WebServices<TApp, TWeb>>,
		Layer.Error<Routes<TWeb>>,
		[Routes<TWeb>] extends [never] ? HostRouteRequirements : Layer.Services<Routes<TWeb>>,
		Sessions<TWeb>
	>
>;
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
type Guarded<TApp, TWeb> = [Rpcs<TApp>] extends [never]
	? unknown
	: TWeb extends { readonly policy: "loopback" }
		? unknown
		: TWeb extends { readonly sessions: SessionPolicy["Service"] }
			? [OpenToAnyone<Rpcs<TApp>>] extends [never]
				? unknown
				: { readonly "A module says who may call it, with a middleware or a subject. These calls are open to anyone": OpenToAnyone<Rpcs<TApp>> }
			: { readonly "Modules with RPCs need sessions, or the loopback policy": never };
export type JobsDescribed<TApp> = [Part<TApp, "jobs">] extends [never]
	? [Layer.Services<LayerPart<ModulesOf<TApp>, "workers">> | Part<TApp, "auth">] extends [never]
		? unknown
		: { readonly "Modules with workers, and auth, need jobs in the description": never }
	: unknown;

export function webHost<const TApp extends AppDescription, TWeb extends WebOptions, E, R>(
	app: TApp & JobsDescribed<TApp>,
	web: Effect.Effect<TWeb & Guarded<TApp, TWeb>, E, R>,
): WebHost<TApp, TWeb, E, R>;
export function webHost(app: AppDescription, web: Effect.Effect<WebOptions, unknown, unknown>): Layer.Layer<never, unknown, unknown> {
	const masked = { config: { sensitiveKeys: app.sensitiveKeys ?? [] } };
	return redactedHost(masked, (sensitive) =>
		Layer.unwrap(
			Effect.gen(function* () {
				// The web options need the opened services, so an address or a proxy setting that refuses the start is read here first.
				yield* hostTransport({});
				const release = app.jobs?.runIn === "web" ? yield* announcedRelease : undefined;
				const modules = yield* describedModules(app);
				if (app.jobs?.runIn === "worker") {
					yield* Effect.logInfo("The jobs of this app run in its worker, not in this process");
				}
				const served = Effect.gen(function* () {
					const { sessions, ...options } = yield* web;
					const pages = sessions === undefined ? undefined : yield* pagesFor(app, modules);
					const group = joinedGroups(modules?.group, pages?.group);
					yield* sensitive.serve({ group });
					const signIn = sessions && {
						services: Layer.merge(options.services ?? Layer.empty, sessions.accountDeletion ?? Layer.empty),
						sessions: Layer.succeed(SessionPolicy, sessions),
					};
					return servedHost(webOptions({ ...options, ...signIn }, group, modules, pages), sensitive);
				});
				return Layer.unwrap(served).pipe(
					Layer.provideMerge(yield* describedServices(app, modules, "web")),
					Layer.provideMerge(yield* describedDatabase(app, modules, "web", release)),
				);
			}),
		),
	).pipe(
		Layer.provideMerge(hostPreflight(app.preflight, hostSensitiveKeys(masked))),
		Layer.provide(Layer.mergeAll(errorLines(app), phoneCounts.pipe(Layer.provideMerge(waitingUses(app))), hostCrypto, hostModels())),
	);
}

const pagesFor = Effect.fnUntraced(function* ({ auth }: AppDescription, modules: DescribedModules | undefined) {
	// Without sessions or roles nobody could hold a page's permission, and only an app with a sign-in has the optional Better Auth and pg-boss.
	return auth?.roles === undefined
		? undefined
		: yield* (yield* Effect.promise(() => import("#readyPages.ts"))).readyPages({ ...auth, roles: auth.roles }, modules);
});

function webOptions(
	{ maxBodySize, policy, services, sessions, ...web }: Omit<WebOptions, "sessions"> & { readonly sessions?: Layer.Layer<SessionPolicy> },
	group: ReturnType<typeof joinedGroups>,
	modules: DescribedModules | undefined,
	pages: Effect.Success<ReturnType<typeof pagesFor>>,
) {
	const shared = {
		...web,
		config: maxBodySize === undefined ? {} : { maxBodySize },
		services: Layer.mergeAll(pages?.services ?? Layer.empty, services ?? Layer.empty),
	};
	const served = {
		group,
		handlers: Layer.mergeAll(pages?.handlers ?? Layer.empty, modules?.handlers ?? Layer.empty),
	};
	if (sessions !== undefined) {
		return { ...shared, ...served, sessions };
	}
	return policy === undefined ? shared : { ...shared, ...served, policy };
}

function joinedGroups(...groups: readonly (RpcGroup.Any | undefined)[]) {
	return RpcGroup.make().merge(...groups.filter(Predicate.isNotUndefined));
}
