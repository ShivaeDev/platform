import { Effect, Layer, Predicate, type Scope } from "effect";
import { RpcGroup } from "effect/rpc";
import type { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import type { AccountDeletion } from "@shivaedev/identity/server/AccountDeletion.ts";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { authenticatedUserLayer } from "@shivaedev/identity/server/session.ts";
import type { AppDescription, DescribedModules } from "#AppDescription.ts";
import { servedHost } from "#appHostHttp.ts";
import { announcedRelease } from "#appRelease.ts";
import { describedDatabase } from "#describedDatabase.ts";
import type { LayerPart, ModulesOf, Part, ProcessErrors, ProcessServices, RunningErrors, RunningServices, Served } from "#describedProcess.ts";
import { describedModules, describedServices } from "#describedServices.ts";
import { hostModels } from "#HostModels.ts";
import { hostCrypto } from "#hostCrypto.ts";
import type { HostRouteRequirements } from "#hostOptions.ts";
import { hostPreflight } from "#hostPreflight.ts";
import { hostSensitiveKeys } from "#hostSensitiveKeys.ts";
import { hostTransport } from "#hostTransport.ts";
import type { ReadyPages } from "#readyPages.ts";
import { redactedHost } from "#redactedHost.ts";
import type { WebOptions } from "#WebOptions.ts";
import type { WrongSetting } from "#WrongSetting.ts";

// A web server without sessions knows no person who could hold a page's permission, so it serves none of the ready pages.
type Pages<TApp, TWeb> = [Sessions<TWeb>] extends [never] ? never : ReadyPages<Part<TApp, "auth">>;
type Rpcs<TApp, TWeb = never> = RpcGroup.Rpcs<Extract<Part<ModulesOf<TApp>, "group">, RpcGroup.Any> | Part<Pages<TApp, TWeb>, "group">>;
type Handlers<TApp, TWeb> = LayerPart<ModulesOf<TApp> | Pages<TApp, TWeb>, "handlers">;
type WebServices<TApp, TWeb> = LayerPart<TWeb | Pages<TApp, TWeb>, "services">;
type RequestLayer<TApp> = LayerPart<ModulesOf<TApp>, "requestServices">;
type Routes<TWeb> = LayerPart<TWeb, "routes">;
type Sessions<TWeb> = [LayerPart<TWeb, "sessions">] extends [never] ? never : SessionPolicy;
type ServedApp<TApp, TWeb> = ReturnType<
	typeof servedHost<
		Rpcs<TApp, TWeb>,
		Layer.Success<Handlers<TApp, TWeb>> | ([Sessions<TWeb>] extends [never] ? never : AuthenticatedUser),
		Layer.Error<Handlers<TApp, TWeb>>,
		Layer.Services<Handlers<TApp, TWeb>>,
		Layer.Success<WebServices<TApp, TWeb>>,
		Layer.Error<WebServices<TApp, TWeb>>,
		Layer.Services<WebServices<TApp, TWeb>>,
		Layer.Error<Routes<TWeb>>,
		[Routes<TWeb>] extends [never] ? HostRouteRequirements : Layer.Services<Routes<TWeb>>,
		Layer.Success<RequestLayer<TApp>>,
		Layer.Services<RequestLayer<TApp>>,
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

type DeletesAccounts<TApp> = [Part<Part<TApp, "auth">, "roles">] extends [never]
	? unknown
	: AccountDeletion extends Layer.Success<LayerPart<ModulesOf<TApp>, "services">>
		? unknown
		: { readonly "Auth with roles serves the Users page, so a registration needs services: accountDeletion(auth)": never };

type Guarded<TApp, TWeb> = TWeb extends { readonly sessions: Layer.Any }
	? DeletesAccounts<TApp>
	: [Rpcs<TApp>] extends [never]
		? unknown
		: TWeb extends { readonly policy: "loopback" }
			? unknown
			: { readonly "Modules with RPCs need sessions, or the loopback policy": never };
// A description without jobs would leave its modules' workers and the session sweep out without a word.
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
				const release = yield* announcedRelease;
				const modules = yield* describedModules(app);
				if (app.jobs?.runIn === "worker") {
					yield* Effect.logInfo("The jobs of this app run in its worker, not in this process");
				}
				const served = Effect.gen(function* () {
					const options = yield* web;
					const pages = yield* pagesFor(app, options, modules);
					const group = joinedGroups(modules?.group, pages?.group);
					yield* sensitive.serve({ group });
					return servedHost(webOptions(options, group, modules, pages, release), sensitive);
				});
				return Layer.unwrap(served).pipe(
					Layer.provideMerge(yield* describedServices(app, modules, "web")),
					Layer.provideMerge(describedDatabase(app, modules, "web", app.jobs?.runIn === "web" ? release : undefined)),
				);
			}),
		),
	).pipe(Layer.provideMerge(hostPreflight(app.preflight, hostSensitiveKeys(masked))), Layer.provide(Layer.merge(hostCrypto, hostModels())));
}

const pagesFor = Effect.fnUntraced(function* ({ auth }: AppDescription, { sessions }: WebOptions, modules: DescribedModules | undefined) {
	// Better Auth and pg-boss are optional, so only a server with a described sign-in loads them.
	return auth === undefined || sessions === undefined
		? undefined
		: yield* (yield* Effect.promise(() => import("#readyPages.ts"))).readyPages(auth, modules);
});

function webOptions(
	{ maxBodySize, policy, services, sessions, ...web }: WebOptions,
	group: ReturnType<typeof joinedGroups>,
	modules: DescribedModules | undefined,
	pages: Effect.Success<ReturnType<typeof pagesFor>>,
	buildVersion: string | undefined,
) {
	const shared = {
		...web,
		config: { ...(buildVersion === undefined ? {} : { buildVersion }), ...(maxBodySize === undefined ? {} : { maxBodySize }) },
		services: Layer.mergeAll(pages?.services ?? Layer.empty, services ?? Layer.empty),
	};
	const served = {
		group,
		handlers: Layer.mergeAll(pages?.handlers ?? Layer.empty, modules?.handlers ?? Layer.empty),
		requestServices: modules?.requestServices ?? Layer.empty,
	};
	if (sessions !== undefined) {
		return {
			...shared,
			...served,
			handlers: Layer.merge(served.handlers, authenticatedUserLayer()),
			sessions,
		};
	}
	return policy === undefined ? shared : { ...shared, ...served, policy };
}

function joinedGroups(...groups: readonly (RpcGroup.Any | undefined)[]) {
	return RpcGroup.make().merge(...groups.filter(Predicate.isNotUndefined));
}
