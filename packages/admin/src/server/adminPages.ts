import { Effect, Layer, Option } from "effect";
import { type Rpc, RpcGroup } from "effect/rpc";
import { type AnyModule, type ModuleHandlers, moduleHandlers } from "@shivaedev/contract/moduleHandlers.ts";
import type { RpcsOf } from "@shivaedev/contract/RpcsOf.ts";
import { permissionOf } from "#page.ts";

// A module's services exist only in its type, and AdminHandlers reads them from there.
export type AdminModule = RpcGroup.Any &
	Pick<AnyModule, "application" | "declaration"> & { readonly "~requires": unknown; readonly requests: ReadonlyMap<string, Rpc.Any> };

export type AdminHandlers<TModule> = TModule extends AnyModule ? ModuleHandlers<TModule> : never;

function served(module: AdminModule): Layer.Layer<never, never, unknown> {
	const { application, declaration } = module;
	return Option.match(permissionOf(module), {
		onNone: () => Layer.effectDiscard(Effect.die(new Error(`Admin module ${declaration.name} checks no permission on some of its operations`))),
		onSome: () => moduleHandlers({ "~requires": {}, application, declaration }),
	});
}

// One module cannot replace another: their RPC tags, the generated subscriptions included, must not collide.
function repeatedTag(modules: readonly AdminModule[]): string | undefined {
	const tags = modules.flatMap(({ requests }) => [...requests.keys()]);
	return tags.find((tag, index) => tags.indexOf(tag) !== index);
}

export function adminPages<const TModules extends readonly AdminModule[]>(
	...modules: TModules
): {
	readonly group: RpcGroup.RpcGroup<RpcsOf<TModules[number]>>;
	readonly handlers: Layer.Layer<
		Layer.Success<AdminHandlers<TModules[number]>>,
		Layer.Error<AdminHandlers<TModules[number]>>,
		Layer.Services<AdminHandlers<TModules[number]>>
	>;
};
export function adminPages(...modules: readonly AdminModule[]): {
	readonly group: RpcGroup.Any;
	readonly handlers: Layer.Layer<never, unknown, unknown>;
} {
	const repeated = repeatedTag(modules);
	return {
		group: RpcGroup.make().merge(...modules),
		handlers:
			repeated === undefined
				? Layer.mergeAll(Layer.empty, ...modules.map(served))
				: Layer.effectDiscard(Effect.die(new Error(`Duplicate admin RPC tag: ${repeated}`))),
	};
}
