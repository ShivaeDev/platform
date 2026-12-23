import { Effect, Layer } from "effect";
import { RpcGroup } from "effect/rpc";
import type { Migrator } from "effect/sql";
import type { JobsEntry } from "@shivaedev/admin/jobs/entry.ts";
import type { ChecksPermission } from "@shivaedev/admin/page.ts";
import { type AdminHandlers, type AdminModule, adminPages } from "@shivaedev/admin/server/adminPages.ts";
import { type AnyModule, type ModuleHandlers, moduleHandlers } from "@shivaedev/contract/moduleHandlers.ts";
import { BoundaryWording } from "@shivaedev/errors/BoundaryWording.ts";
import { AccountHandOvers } from "@shivaedev/identity/server/AccountHandOvers.ts";
import type { SchemaComponent } from "@shivaedev/sql/SchemaComponent.ts";
import type { AppModule, ModuleLayer } from "#AppModule.ts";
import type { DuplicateModuleQueue } from "#DuplicateModuleQueue.ts";
import type { MigrationOptions } from "#MigrationOptions.ts";
import { ModuleReplacements } from "#ModuleReplacements.ts";
import { moduleQueues } from "#moduleQueues.ts";
import type { ProvidedModules } from "#providedModules.ts";
import type { GlobalServices } from "#requestServices.ts";

interface ModuleOptions {
	readonly wording?: typeof BoundaryWording.Service;
}

type ModuleField<TModules, TKey extends PropertyKey> = TModules extends unknown ? (TKey extends keyof TModules ? TModules[TKey] : never) : never;
type Layers<TModules extends readonly AppModule[], TKey extends "handlers" | "services" | "ports" | "workers" | "requestServices"> = Extract<
	ModuleField<TModules[number], TKey>,
	Layer.Any
>;
type ServedHandlers<TModule> = TModule extends { readonly module: infer TDefined extends AnyModule } ? ModuleHandlers<TDefined> : never;
// A registration typed as AppModule has lost its module's services, so ServedHandlers would serve it as requiring nothing.
// Only a tuple is checked: inference sees the bare constraint, and a check that refuses it breaks inference of every registration list.
type WidenedModule<TModule> =
	| (TModule extends { readonly module: infer TDefined } ? (TDefined extends AnyModule ? never : TModule) : never)
	| (TModule extends { readonly admin: readonly (infer TServed)[] } ? (TServed extends AnyModule ? never : TModule) : never);
type AdminPermissions<TModule> = TModule extends { readonly admin: readonly (infer TServed)[] } ? ChecksPermission<TServed> : unknown;
type ExactModules<TModules extends readonly AppModule[]> = number extends TModules["length"]
	? unknown
	: {
			readonly [TKey in keyof TModules]: [WidenedModule<TModules[TKey]>] extends [never]
				? AdminPermissions<TModules[TKey]>
				: { readonly "Declare a defined module's registration with satisfies AppModule so its type keeps the module's services": never };
		};
type Groups<TModules extends readonly AppModule[]> = Extract<
	ModuleField<TModules[number], "group"> | ModuleField<TModules[number], "module">,
	RpcGroup.Any
>;
type Served<TModules extends readonly AppModule[]> = Extract<ModuleField<TModules[number], "admin">, readonly AdminModule[]>[number];
type Handlers<TModules extends readonly AppModule[]> =
	Layers<TModules, "handlers"> | ServedHandlers<TModules[number]> | AdminHandlers<Served<TModules>>;
type Queues<TModules extends readonly AppModule[]> = Extract<ModuleField<TModules[number], "queues">, readonly JobsEntry[]>[number];
type Ports<TModules extends readonly AppModule[]> = Layers<TModules, "ports">;
type RequestLayer<TModule> = TModule extends { readonly requestServices: infer TLayer extends Layer.Any } ? TLayer : never;
type RequestServices<TModules extends readonly AppModule[]> = RequestLayer<TModules[number]>;
type Services<TModules extends readonly AppModule[]> = Layers<TModules, "services">;
type Migrations<TModules extends readonly AppModule[]> = ModuleField<TModules[number], "migrations">;
type MigrationRequirements<TModules extends readonly AppModule[]> = Effect.Services<ModuleField<Migrations<TModules>, "loader">>;
type Components<T> = T extends readonly (infer TComponent extends SchemaComponent<unknown, unknown>)[] ? TComponent : never;
type ModuleComponents<TModules extends readonly AppModule[]> = Components<ModuleField<Migrations<TModules>, "components">>;
type HandOvers<TModules extends readonly AppModule[]> = Effect.Services<ModuleField<TModules[number], "accountHandOver">>;

export function appModules<const TModules extends readonly AppModule[]>(
	modules: TModules &
		GlobalServices<Layer.Services<Services<NoInfer<TModules>>>, Layer.Success<RequestServices<NoInfer<TModules>>>> &
		ExactModules<NoInfer<TModules>> &
		ProvidedModules<NoInfer<TModules>>,
	options?: ModuleOptions,
): Effect.Effect<
	{
		readonly workers: Layer.Layer<
			Layer.Success<Layers<TModules, "workers">>,
			Layer.Error<Layers<TModules, "workers">>,
			Layer.Services<Layers<TModules, "workers">>
		>;
		readonly queues: readonly Queues<TModules>[];
		readonly group: RpcGroup.RpcGroup<RpcGroup.Rpcs<Groups<TModules> | Served<TModules>>>;
		readonly handlers: Layer.Layer<Layer.Success<Handlers<TModules>>, Layer.Error<Handlers<TModules>>, Layer.Services<Handlers<TModules>>>;
		readonly requestServices: Layer.Layer<
			Layer.Success<Layers<TModules, "requestServices">>,
			never,
			Layer.Services<Layers<TModules, "requestServices">>
		>;
		readonly services: Layer.Layer<
			Layer.Success<Services<TModules> | Ports<TModules>>,
			Layer.Error<Services<TModules> | Ports<TModules>>,
			| Exclude<HandOvers<TModules>, Layer.Success<Services<TModules> | Ports<TModules>>>
			| Exclude<Layer.Services<Services<TModules>>, Layer.Success<Ports<TModules>>>
			| Layer.Services<Ports<TModules>>
		>;
		readonly migrations: {
			readonly loader: Migrator.Loader<MigrationRequirements<TModules>>;
			readonly components: readonly ModuleComponents<TModules>[];
		};
	},
	DuplicateModuleQueue
>;
export function appModules(
	modules: readonly AppModule[],
	options?: ModuleOptions,
): Effect.Effect<
	{
		readonly workers: ModuleLayer;
		readonly queues: readonly JobsEntry[];
		readonly group: RpcGroup.Any;
		readonly handlers: ModuleLayer;
		readonly migrations: MigrationOptions<unknown, unknown>;
		readonly requestServices: Layer.Layer<never, never, unknown>;
		readonly services: ModuleLayer;
	},
	DuplicateModuleQueue
> {
	return composeModules(modules, options);
}

const composeModules = Effect.fnUntraced(function* (modules: readonly AppModule[], options?: ModuleOptions) {
	const queues = yield* moduleQueues(modules);
	const admin = adminPages(...modules.flatMap((module) => module.admin ?? []));
	const defaults = Layer.mergeAll(Layer.empty, ...modules.map((module) => module.ports ?? Layer.empty));
	const ports = Layer.merge(defaults, (yield* ModuleReplacements).layer);
	const handOvers = modules.flatMap(({ accountHandOver }) => (accountHandOver === undefined ? [] : [accountHandOver]));
	const wording = Layer.succeed(BoundaryWording, options?.wording ?? BoundaryWording.defaultValue());
	return {
		group: RpcGroup.make().merge(...modules.flatMap(servedGroup), admin.group),
		handlers: Layer.mergeAll(admin.handlers, ...modules.flatMap(servedHandlers)).pipe(Layer.provideMerge(wording)),
		migrations: {
			components: modules.flatMap((module) => module.migrations?.components ?? []),
			loader: Effect.all(modules.flatMap((module) => (module.migrations === undefined ? [] : [module.migrations.loader]))).pipe(
				Effect.map((entries) => entries.flat()),
			),
		},
		queues,
		requestServices: Layer.mergeAll(Layer.empty, ...modules.map((module) => module.requestServices ?? Layer.empty)),
		services: Layer.effect(AccountHandOvers, Effect.all(handOvers)).pipe(
			Layer.provideMerge(Layer.mergeAll(wording, ...modules.map((module) => module.services ?? Layer.empty))),
			Layer.provideMerge(ports),
		),
		workers: Layer.mergeAll(Layer.empty, ...modules.map((module) => module.workers ?? Layer.empty)),
	};
});

function servedGroup(module: AppModule): readonly RpcGroup.Any[] {
	if (module.module !== undefined) {
		return [module.module];
	}
	return module.group === undefined ? [] : [module.group];
}

// The overload types each module's handlers from its operations' services; at run time moduleHandlers reads only its operations.
function servedHandlers(module: AppModule): readonly ModuleLayer[] {
	if (module.module !== undefined) {
		return [moduleHandlers({ "~requires": {}, application: module.module.application, declaration: module.module.declaration })];
	}
	return module.handlers === undefined ? [] : [module.handlers];
}
