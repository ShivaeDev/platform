import { Context, Option } from "effect";
import { HttpServerRequest } from "effect/http";
import { maskedAddress, replaceWhole } from "@shivaedev/errors/maskedPath.ts";
import { REDACTED, type SensitiveKey, withTextMask } from "@shivaedev/errors/sensitive.ts";
import { routeOf } from "#requestRoute.ts";

type TextMask = (text: string) => string;

const decodedPath = Option.liftThrowable(decodeURIComponent);
const masks = new WeakMap<HttpServerRequest.HttpServerRequest, Map<string, TextMask | undefined>>();

function decoded(path: string) {
	return Option.getOrElse(decodedPath(path), () => path);
}
function pathMask(url: string, route: string | undefined): TextMask | undefined {
	// URL.parse is newer than the oldest iPhone the projects support, and a phone app's story runs its host beside that page.
	if (!URL.canParse(url, "http://host.invalid")) {
		return (text) => replaceWhole(text, url, REDACTED);
	}
	const path = new URL(url, "http://host.invalid").pathname;
	const underPrefix = route !== undefined && route !== "/*" && route.endsWith("/*");
	const shown = underPrefix ? route : maskedAddress(path, route);
	const forms = [...new Set([path, decoded(path)])].filter((form) => form !== shown);
	return forms.length === 0 ? undefined : (text) => forms.reduce((masked, form) => replaceWhole(masked, form, shown), text);
}

// A diagnostic made while serving a request often repeats its path, such as an HttpServerError's message, so it shows the path the way
// the request's span does: as the matched route, or with each id masked. A request target no URL parser reads is masked whole.
export function requestTextMask(context: Context.Context<never>): TextMask | undefined {
	const request = Context.getOption(context, HttpServerRequest.HttpServerRequest);
	if (Option.isNone(request)) {
		return undefined;
	}
	const route = routeOf(context, request.value);
	const byRoute = masks.get(request.value) ?? new Map<string, TextMask | undefined>();
	masks.set(request.value, byRoute);
	const key = route ?? "";
	if (!byRoute.has(key)) {
		byRoute.set(key, pathMask(request.value.url, route));
	}
	return byRoute.get(key);
}

export function requestPathMask(context: Context.Context<never>, sensitive: SensitiveKey): SensitiveKey {
	const mask = requestTextMask(context);
	return mask === undefined ? sensitive : withTextMask(sensitive, mask);
}
