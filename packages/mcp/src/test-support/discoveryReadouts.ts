import { Effect, Schema } from "effect";
import { type Engine, path } from "#test/host.ts";

const ResourceMetadata = Schema.decodeUnknownSync(
	Schema.fromJsonString(
		Schema.Struct({
			authorizationServers: Schema.NonEmptyArray(Schema.String),
			resource: Schema.String,
			scopesSupported: Schema.Array(Schema.String),
		}).pipe(Schema.encodeKeys({ authorizationServers: "authorization_servers", scopesSupported: "scopes_supported" })),
	),
);
const AuthorizationServerMetadata = Schema.decodeUnknownSync(
	Schema.fromJsonString(Schema.Struct({ tokenEndpoint: Schema.String }).pipe(Schema.encodeKeys({ tokenEndpoint: "token_endpoint" }))),
);

function json<A>(url: string, decode: (body: string) => A) {
	return Effect.promise(async () => {
		const response = await fetch(url);
		const body = await response.text();
		if (!response.ok) {
			throw new Error(`${url} answered ${response.status}: ${body}`);
		}
		return decode(body);
	});
}

const RESOURCE_METADATA = "/.well-known/oauth-protected-resource/mcp";

export function discoveryReadouts(engine: Engine) {
	function resourceMetadata() {
		return json(new URL(RESOURCE_METADATA, engine.baseUrl).href, ResourceMetadata);
	}
	return {
		discoveryCaching: () =>
			Effect.gen(function* () {
				const issuer = new URL((yield* resourceMetadata()).authorizationServers[0]);
				const documents = {
					"authorization server metadata": new URL(`/.well-known/oauth-authorization-server${issuer.pathname.replace(/\/$/u, "")}`, issuer).href,
					"protected resource metadata": new URL(RESOURCE_METADATA, engine.baseUrl).href,
				};
				return yield* Effect.forEach(Object.entries(documents), ([name, url]) =>
					Effect.promise(async () => `${name}: ${(await fetch(url)).headers.get("cache-control") ?? "no cache-control"}`),
				);
			}),
		resourceMetadata: () =>
			Effect.map(resourceMetadata(), (metadata) => ({
				authorizationServers: metadata.authorizationServers.map((url) => path(engine, url)),
				resource: path(engine, metadata.resource),
				scopes: metadata.scopesSupported,
			})),
		tokenEndpointOfItsAuthorizationServer: () =>
			Effect.gen(function* () {
				const issuer = new URL((yield* resourceMetadata()).authorizationServers[0]);
				const metadata = yield* json(
					new URL(`/.well-known/oauth-authorization-server${issuer.pathname.replace(/\/$/u, "")}`, issuer).href,
					AuthorizationServerMetadata,
				);
				return path(engine, metadata.tokenEndpoint);
			}),
	};
}
