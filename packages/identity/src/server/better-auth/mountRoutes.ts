import type { AuthContext } from "better-auth";
import { Array, Effect } from "effect";
import { HttpRouter } from "effect/http";
import { localAuthGuard } from "#server/adapters/local.ts";
import type { authRouteHandler } from "#server/better-auth/routeHandler.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";

const CALLBACK = "/callback/:id";

type Method = Parameters<HttpRouter.HttpRouter["add"]>[0];
interface Endpoint {
	readonly options?: { readonly method?: Method | readonly Method[] };
	readonly path?: string;
}

// Traces and logs name a request by its route, so each address that Better Auth knows is one, with a word for each parameter that may hold a
// token. The callback of a provider that the app declares is named in full. An address takes only its own methods, because the router keeps a
// table for each of 35, and the last route answers the others.
function addresses(api: object, { socialProviders }: Pick<AuthContext, "socialProviders">): readonly (readonly [Method, string])[] {
	const known = Object.values(api).flatMap(({ options, path }: Endpoint) =>
		path === undefined ? [] : Array.ensure(options?.method ?? "*").map((method) => [method, path] as const),
	);
	const callbacks = socialProviders.flatMap(({ id }) => (["GET", "POST"] as const).map((method) => [method, CALLBACK.replace(":id", id)] as const));
	return [...known, ...callbacks, ["*", "/*"]];
}

// With native origins the route serves bearer sessions, so every method with a session is held to the transport /rpc requires.
export function mountRoutes(handler: ReturnType<typeof authRouteHandler>, api: object, context: Pick<AuthContext, "socialProviders">) {
	const routes = addresses(api, context);
	return HttpRouter.use((router) =>
		Effect.gen(function* () {
			const { nativeOrigins: native, origin } = yield* SessionPolicy;
			const handle = native === undefined ? handler : localAuthGuard(handler, [...native, ...(origin.trustedOrigins ?? [])]);
			yield* Effect.forEach(routes, ([method, address]) => router.add(method, `/api/auth${address}`, handle), { discard: true });
		}),
	);
}
