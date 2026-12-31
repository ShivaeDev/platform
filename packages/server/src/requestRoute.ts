import { Context, Effect, Option } from "effect";
import { HttpRouter, HttpServerRequest } from "effect/http";

const routes = new WeakMap<HttpServerRequest.HttpServerRequest, string>();

// The log line and the trace of a request are written after Effect has left its route.
export const rememberedRoute = Effect.gen(function* () {
	const { route } = yield* HttpRouter.RouteContext;
	routes.set(yield* HttpServerRequest.HttpServerRequest, route.path);
	return route.path;
});

export function routeIn(context: Context.Context<never>): string | undefined {
	const inside = Option.map(Context.getOption(context, HttpRouter.RouteContext), ({ route }) => route.path);
	const request = Context.getOption(context, HttpServerRequest.HttpServerRequest);
	return Option.getOrUndefined(Option.orElse(inside, () => Option.flatMapNullishOr(request, (asked) => routes.get(asked))));
}
