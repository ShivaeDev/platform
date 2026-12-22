import { Layer } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { appHost } from "#appHost.ts";
import { host } from "#test/app-host/story.ts";

export const existingApi = host.trait("configured", "the app serves its own API at /rpc and no native RPC", (state) => {
	state.build = () =>
		appHost({ config: state.config, routes: HttpRouter.add("*", "/rpc", HttpServerResponse.text("Existing API")), services: Layer.empty });
});
