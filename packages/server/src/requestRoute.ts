import { Context, Option } from "effect";
import { HttpRouter, type HttpServerRequest } from "effect/http";

const routes = new WeakMap<HttpServerRequest.HttpServerRequest, string>();

// The log line and the trace of a request are written after Effect has left its route.
export function rememberRoute(request: HttpServerRequest.HttpServerRequest, route: string) {
	routes.set(request, route);
}

export function routeOf(context: Context.Context<never>, request: HttpServerRequest.HttpServerRequest): string | undefined {
	const inside = Option.map(Context.getOption(context, HttpRouter.RouteContext), ({ route }) => route.path);
	return Option.getOrElse(inside, () => routes.get(request));
}
