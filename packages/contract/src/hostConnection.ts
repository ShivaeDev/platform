import { Result } from "effect";
import { pageRpcUrl } from "#adapters/pageRpcUrl.ts";
import type { ClientOptions } from "#ClientOptions.ts";
import { namedHost } from "#namedHost.ts";

function isOn(origin: string, url: string) {
	return Result.getOrUndefined(Result.try(() => new URL(url.replace(/^ws/u, "http")).origin)) === origin;
}

// A client with a URL of its own gets the named host's credential only when that URL is on the named host.
export function hostConnection(options: Pick<ClientOptions, "bearerToken" | "url">) {
	const host = namedHost();
	const url = options.url ?? (host === undefined ? pageRpcUrl() : new URL("/rpc", host.origin).href);
	const stored = host !== undefined && isOn(host.origin, url) ? host.bearerToken : null;
	return { bearerToken: options.bearerToken ?? stored ?? undefined, url: url.replace(/^http/u, "ws") };
}
