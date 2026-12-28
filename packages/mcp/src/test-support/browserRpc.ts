import { Effect, Layer, Schema } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { Rpc, RpcClient, RpcGroup, RpcSerialization } from "effect/rpc";
import { ConnectedClients } from "@shivaedev/identity/generated/ConnectedClients.ts";
import { PersonalTokens } from "@shivaedev/identity/generated/PersonalTokens.ts";
import { Identity } from "@shivaedev/identity/identity.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";

export const BrowserApi = RpcGroup.make(Rpc.make("browserIdentity", { success: Schema.String })).middleware(AuthenticatedUser);
export const browserHandlers = rpcHandlers(BrowserApi, { browserIdentity: () => Effect.map(Identity, ({ id }) => id) });

const AppApi = BrowserApi.merge(ConnectedClients, PersonalTokens);

export function appClient(baseUrl: string, headers: Readonly<Record<string, string>>) {
	const protocol = RpcClient.layerProtocolHttp({
		transformClient: (http) => HttpClient.mapRequest(http, HttpClientRequest.setHeaders(headers)),
		url: `${baseUrl}/rpc`,
	}).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson]));
	return Effect.flatMap(Layer.build(protocol), (services) => RpcClient.make(AppApi, { flatten: true }).pipe(Effect.provideContext(services)));
}

export function browserIdentity(baseUrl: string, headers: Readonly<Record<string, string>>) {
	return Effect.flatMap(appClient(baseUrl, headers), (rpc) => rpc("browserIdentity", undefined)).pipe(
		Effect.catchTag("Unauthorized", () => Effect.succeed("unauthorized")),
	);
}
