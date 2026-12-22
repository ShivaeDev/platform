import { Effect, Layer, type Scope } from "effect";
import { RpcGroup } from "effect/rpc";
import type { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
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
import { redactedHost } from "#redactedHost.ts";
import type { WebOptions } from "#WebOptions.ts";
import type { WrongSetting } from "#WrongSetting.ts";

type Rpcs<TApp> = RpcGroup.Rpcs<Extract<Part<ModulesOf<TApp>, "group">, RpcGroup.Any>>;
type Handlers<TApp> = LayerPart<ModulesOf<TApp>, "handlers">;
type RequestLayer<TApp> = LayerPart<ModulesOf<TApp>, "requestServices">;
type Routes<TWeb> = LayerPart<TWeb, "routes">;
type Sessions<TWeb> = [LayerPart<TWeb, "sessions">] extends [never] ? never : SessionPolicy;
type ServedApp<TApp, TWeb> = ReturnType<
	typeof servedHost<
		Rpcs<TApp>,
		Layer.Success<Handlers<TApp>> | ([Sessions<TWeb>] extends [never] ? never : AuthenticatedUser),
		Layer.Error<Handlers<TApp>>,
		Layer.Services<Handlers<TApp>>,
		Layer.Success<LayerPart<TWeb, "services">>,
		Layer.Error<LayerPart<TWeb, "services">>,
		Layer.Services<LayerPart<TWeb, "services">>,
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

type Guarded<TApp, TWeb> = TWeb extends { readonly sessions: Layer.Any }
	? unknown
	: [Layer.Services<LayerPart<Part<ModulesOf<TApp>, "admin">, "documents">>] extends [never]
		? [Rpcs<TApp>] extends [never]
			? unknown
			: TWeb extends { readonly policy: "loopback" }
				? unknown
				: { readonly "Modules with RPCs need sessions, or the loopback policy": never }
		: { readonly "Modules with admin pages need sessions": never };
// A description without jobs would leave its modules' workers out without a word.
export type JobsDescribed<TApp> = [Part<TApp, "jobs">] extends [never]
	? [Layer.Services<LayerPart<ModulesOf<TApp>, "workers">>] extends [never]
		? unknown
		: { readonly "Modules with workers need jobs in the description": never }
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
					const group = rpcGroup(modules);
					const options = webOptions(yield* web, group, modules, release);
					yield* sensitive.serve({ group });
					return servedHost(options, sensitive);
				});
				return Layer.unwrap(served).pipe(
					Layer.provideMerge(describedServices(app, modules, "web")),
					Layer.provideMerge(describedDatabase(app, modules, "web", app.jobs?.runIn === "web" ? release : undefined)),
				);
			}),
		),
	).pipe(Layer.provideMerge(hostPreflight(app.preflight, hostSensitiveKeys(masked))), Layer.provide(Layer.merge(hostCrypto, hostModels())));
}

function rpcGroup(modules: DescribedModules | undefined) {
	return RpcGroup.make().merge(...(modules === undefined ? [] : [modules.group]));
}

function webOptions(
	{ maxBodySize, policy, services, sessions, ...web }: WebOptions,
	group: ReturnType<typeof rpcGroup>,
	modules: DescribedModules | undefined,
	buildVersion: string | undefined,
) {
	const shared = {
		...web,
		config: { ...(buildVersion === undefined ? {} : { buildVersion }), ...(maxBodySize === undefined ? {} : { maxBodySize }) },
		services: Layer.mergeAll(Layer.empty, services ?? Layer.empty),
	};
	const served = {
		group,
		handlers: Layer.mergeAll(Layer.empty, modules?.handlers ?? Layer.empty),
		requestServices: modules?.requestServices ?? Layer.empty,
	};
	if (sessions !== undefined) {
		return {
			...shared,
			...served,
			admin: { documents: modules?.admin.documents ?? Layer.empty },
			handlers: Layer.merge(served.handlers, authenticatedUserLayer()),
			sessions,
		};
	}
	return policy === undefined ? shared : { ...shared, ...served, policy };
}
