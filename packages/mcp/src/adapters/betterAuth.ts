import { Effect, Layer, Option } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import type { RoleSet } from "@shivaedev/access/roleSet.ts";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { fetchRoute } from "@shivaedev/http/server/fetchRoute.ts";
import {
	betterAuthOauthProvider,
	type OauthResourceOptions,
	oauthAuthorizationMetadata,
} from "@shivaedev/identity/server/better-auth/adapters/oauthProvider.ts";
import { OauthGrants } from "@shivaedev/identity/server/oauthGrants.ts";
import type { OriginPolicy } from "@shivaedev/identity/server/origin.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { accessTokenVerifier, type SigningAuth } from "#adapters/accessTokenVerifier.ts";

export function mcpProvider({ scopes = ["mcp"], ...options }: OauthResourceOptions): ReturnType<typeof betterAuthOauthProvider> {
	return betterAuthOauthProvider({ ...options, scopes });
}

export const betterAuthMcp = Effect.fn("Mcp.betterAuthMcp")(function* (options: {
	readonly mounted: {
		readonly auth: SigningAuth & { readonly api: { readonly "getOAuthServerConfig": () => Promise<{ readonly issuer: string }> } };
		readonly sessions: { readonly origin: OriginPolicy; readonly roles?: RoleSet };
	};
	readonly resource: string;
}) {
	const config = yield* Effect.tryPromise({
		catch: (cause) => Object.assign(new AuthUnavailable({ message: "OAuth provider configuration failed" }), { cause }),
		try: () => options.mounted.auth.api.getOAuthServerConfig(),
	});
	const grants = yield* OauthGrants;
	const { mounted, resource } = options;
	const { auth } = mounted;
	const { origin, roles } = mounted.sessions;
	const url = new URL(resource);
	const metadataPath = `/.well-known/oauth-protected-resource${url.pathname}` as const;
	const resourceMetadataUrl = new URL(metadataPath, url).href;
	const authorizationMetadataPath = `/.well-known/oauth-authorization-server${new URL(config.issuer).pathname.replace(/\/$/u, "")}` as const;
	const verify = accessTokenVerifier(auth, resource, config.issuer);
	const authenticate = Effect.fn("Mcp.authenticate")(function* (authorization: string | undefined) {
		const token = /^Bearer (?<token>.+)$/iu.exec(authorization ?? "")?.groups?.token;
		if (token === undefined) {
			return Option.none();
		}
		const claims = yield* verify(token);
		if (Option.isNone(claims)) {
			return Option.none();
		}
		const grant = yield* grants.resolveGrant(claims.value.grantId, claims.value.sub, claims.value.clientId);
		return Option.filter(grant, (live) => live.scopes.includes("mcp")).pipe(Option.map(({ user }) => ({ user })));
	});
	const sessions = Layer.succeed(SessionPolicy, {
		// An AI client acts with the grants its person has in the browser, and the OAuth endpoints admit the same browser origins.
		origin,
		...(roles === undefined ? {} : { roles }),
		provider: {
			get: (headers) => (headers.cookie === undefined ? authenticate(headers.authorization) : Effect.succeed(Option.none())),
		},
	});
	const routes = HttpRouter.use((router) =>
		Effect.gen(function* () {
			yield* router.add(
				"GET",
				metadataPath,
				HttpServerResponse.jsonUnsafe(
					{ "authorization_servers": [config.issuer], resource, "scopes_supported": ["mcp"] },
					{ headers: { "cache-control": "no-store" } },
				),
			);
			yield* router.add(
				"GET",
				authorizationMetadataPath,
				fetchRoute((web) => oauthAuthorizationMetadata(auth, web)).pipe(
					Effect.map((response) => HttpServerResponse.setHeader(response, "cache-control", "no-store")),
				),
			);
		}),
	);
	return { resourceMetadataUrl, routes, sessions };
});
