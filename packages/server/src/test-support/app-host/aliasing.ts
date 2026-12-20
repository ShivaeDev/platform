import { Layer } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { staticAssets } from "#test/app-host/fixture.ts";
import { io } from "#test/app-host/state.ts";
import { host } from "#test/app-host/story.ts";

export const PUBLIC_URL = "https://www.example.com";

export function aliasing(aliasHosts: readonly string[], trustedProxy?: string) {
	return host.trait(
		"configured",
		`the SPA at ${PUBLIC_URL} declares the alias hosts ${aliasHosts.join(", ")} and serves an association file under /.well-known/${trustedProxy === undefined ? "" : `, trusting the proxy at ${trustedProxy}`}`,
		(state) =>
			io(async () => {
				const files = await staticAssets();
				state.cleanup.push(files.close);
				state.assets = { root: files.path, spa: true };
				state.aliasHosts = aliasHosts;
				state.env = { ...state.env, "PUBLIC_URL": PUBLIC_URL, ...(trustedProxy === undefined ? {} : { "TRUSTED_PROXY": trustedProxy }) };
				// Only a session host reads TRUSTED_PROXY; a loopback-policy host trusts no proxy.
				state.loopback = trustedProxy === undefined;
				state.routes = Layer.mergeAll(
					HttpRouter.add("GET", "/.well-known/assetlinks.json", HttpServerResponse.text("Association statements")),
					HttpRouter.add("POST", "/notes", HttpServerResponse.text("Note saved")),
				);
			}),
	);
}
