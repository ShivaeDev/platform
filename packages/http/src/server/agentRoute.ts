import { Effect, Layer } from "effect";
import { AgUiServer } from "effect/ai";
import { HttpRouter, HttpServer } from "effect/http";

// Effect serves an agent as an HttpApi, which keeps the services it is made with. Made for each call, it gives a tool the caller of that call.
export function agentRoute<R>(agent: AgUiServer.Agent<R>) {
	return Effect.flatten(HttpRouter.toHttpEffect(AgUiServer.layerHttp({ agent, path: "/*" }).pipe(Layer.provide(HttpServer.layerServices))));
}
