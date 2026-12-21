import { Context, Option } from "effect";
import { HttpRouter, HttpServerRequest } from "effect/http";
import { maskedAddress, replaceWhole } from "@shivaedev/errors/maskedPath.ts";
import { type SensitiveKey, withTextMask } from "@shivaedev/errors/sensitive.ts";

const decodedPath = Option.liftThrowable(decodeURIComponent);
function decoded(path: string) {
	return Option.getOrElse(decodedPath(path), () => path);
}

// A diagnostic made while serving a request often repeats its path, such as an HttpServerError's message, so it shows the path the way
// the request's span does: as the matched route, or with each id masked.
export function requestPathMask(context: Context.Context<never>, sensitive: SensitiveKey): SensitiveKey {
	const request = Context.getOption(context, HttpServerRequest.HttpServerRequest);
	if (Option.isNone(request)) {
		return sensitive;
	}
	const path = new URL(request.value.url, "http://host.invalid").pathname;
	if (path === "/") {
		return sensitive;
	}
	const route = Option.map(Context.getOption(context, HttpRouter.RouteContext), ({ route: matched }) => matched.path);
	const shown = maskedAddress(path, Option.getOrUndefined(route));
	const forms = [...new Set([path, decoded(path)])];
	return withTextMask(sensitive, (text) => forms.reduce((masked, form) => replaceWhole(masked, form, shown), text));
}
