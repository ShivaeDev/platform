import type { AuthContext } from "better-auth";
import { Effect, Option } from "effect";
import { HttpRouter } from "effect/http";
import { localAuthGuard } from "#server/adapters/local.ts";
import type { authRouteHandler } from "#server/better-auth/routeHandler.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";

const CALLBACK = "/callback/:id";

// Traces and logs name a request by its route, so each address that Better Auth knows is one, with a word for each parameter that may hold a
// token. The callback of a provider that the app declares is named in full.
function addresses(api: object, { socialProviders }: Pick<AuthContext, "socialProviders">) {
	const known = Object.values(api).flatMap(({ path }: { readonly path?: string }) => path ?? []);
	return new Set([...known, ...socialProviders.map(({ id }) => CALLBACK.replace(":id", id)), "/*"]);
}

// With native origins the route serves bearer sessions, so every method with a session is held to the transport /rpc requires.
export function mountRoutes(handler: ReturnType<typeof authRouteHandler>, api: object, context: Pick<AuthContext, "socialProviders">) {
	const routes = addresses(api, context);
	return HttpRouter.use((router) =>
		Effect.gen(function* () {
			const policy = Option.getOrUndefined(yield* Effect.serviceOption(SessionPolicy));
			const native = policy?.nativeOrigins;
			const handle = native === undefined ? handler : localAuthGuard(handler, [...native, ...(policy?.origin.trustedOrigins ?? [])]);
			yield* Effect.forEach(routes, (address) => router.add("*", `/api/auth${address}`, handle), { discard: true });
		}),
	);
}
