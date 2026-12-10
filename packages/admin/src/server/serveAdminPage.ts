import { Context, Effect, Layer, Option } from "effect";
import type { Rpc, RpcGroup, RpcMiddleware } from "effect/rpc";
import { type AnyModule, type ModuleHandlers, moduleHandlers } from "@shivaedev/contract/moduleHandlers.ts";
import type { Identity, SessionUser } from "@shivaedev/identity/identity.ts";
import type { IdentityFailures } from "@shivaedev/identity/middleware.ts";
import { permissionLayer } from "@shivaedev/identity/server/permissionLayer.ts";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { AdminPage } from "#page.ts";

export type ServedModule = AnyModule &
	RpcGroup.Any & {
		readonly requests: ReadonlyMap<string, Rpc.AnyWithProps>;
		middleware: (middleware: RpcMiddleware.AnyService) => RpcGroup.Any;
	};

export interface ServedAdminPage {
	readonly group: RpcGroup.Any;
	readonly handlers: Layer.Layer<never, unknown, unknown>;
	readonly page: AdminPage;
}

type Same<TLeft, TRight> = [TLeft] extends [TRight] ? ([TRight] extends [TLeft] ? true : false) : false;
type Tags<TGroup> = TGroup extends RpcGroup.RpcGroup<infer TRpcs> ? TRpcs["_tag"] : never;

// The host serves exactly the module's operations under the page's permission, so a module with more would widen the page.
type ServesThePage<TPage extends AdminPage, TModule extends ServedModule> =
	Same<Tags<TModule["application"]>, Tags<TPage["contract"]["application"]>> extends true
		? unknown
		: { readonly "The module must serve exactly the page's operations": TPage["route"]["path"] };

type PagePermission<TPage extends AdminPage> = Extract<Rpc.Middleware<RpcGroup.Rpcs<TPage["contract"]>>, { readonly key: TPage["permissionKey"] }>;

export function serveAdminPage<const TPage extends AdminPage, const TModule extends ServedModule>(
	page: TPage,
	module: TModule & ServesThePage<TPage, TModule>,
): {
	readonly group: RpcGroup.RpcGroup<RpcGroup.Rpcs<TPage["contract"]>>;
	readonly handlers: Layer.Layer<
		Layer.Success<ModuleHandlers<TModule>> | PagePermission<TPage>,
		never,
		Layer.Services<ModuleHandlers<TModule>> | SessionPolicy
	>;
	readonly page: TPage;
};
export function serveAdminPage(page: AdminPage, module: ServedModule): ServedAdminPage {
	const handlers = Layer.unwrap(validateModule(page, module).pipe(Effect.as(moduleHandlers(module).pipe(Layer.provideMerge(pagePermission(page))))));
	return { group: withPermission(module, page), handlers, page };
}

function tagsOf(group: { readonly requests: ReadonlyMap<string, Rpc.Any> }) {
	return new Set(group.requests.keys());
}

const validateModule = Effect.fnUntraced(function* (page: AdminPage, module: ServedModule) {
	const pageTags = tagsOf(page.contract);
	const moduleTags = tagsOf(module);
	if (pageTags.size !== moduleTags.size || [...pageTags].some((tag) => !moduleTags.has(tag))) {
		return yield* Effect.die(new Error(`Admin page ${page.route.path} is served by a module whose operations differ from the page's`));
	}
});

function pagePermission(page: AdminPage) {
	const middleware = Context.Service<unknown, RpcMiddleware.RpcMiddleware<Identity | SessionUser, IdentityFailures, never>>(page.permissionKey);
	return permissionLayer(Object.assign(middleware, { permission: page.route.permission }));
}

// The page's contract carries its permission on every RPC; the module that serves it gets the same middleware unless it has it.
function withPermission(module: ServedModule, page: AdminPage): RpcGroup.Any {
	const requests: ReadonlyMap<string, Rpc.AnyWithProps> = page.contract.requests;
	const [first] = requests.values();
	const permission = Option.fromUndefinedOr(first?.middlewares).pipe(
		Option.flatMap((middlewares) => Option.fromUndefinedOr([...middlewares].find((middleware) => middleware.key === page.permissionKey))),
	);
	const guarded = [...module.requests.values()].every((rpc) => [...rpc.middlewares].some((middleware) => middleware.key === page.permissionKey));
	return Option.isNone(permission) || guarded ? module : module.middleware(permission.value);
}
