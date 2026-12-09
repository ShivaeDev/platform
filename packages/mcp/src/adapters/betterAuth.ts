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
import { accessTokenVerifier, type JwksSource } from "#adapters/accessTokenVerifier.ts";

export function mcpProvider({ scopes = ["mcp"], ...options }: OauthResourceOptions): ReturnType<typeof betterAuthOauthProvider> {
	return betterAuthOauthProvider({ ...options, scopes });
}

export const betterAuthMcp = Effect.fn("Mcp.betterAuthMcp")(function* (options: {
	readonly mounted: {
		readonly auth: {
			readonly api: { readonly "getOAuthServerConfig": () => Promise<{ readonly issuer: string; readonly "jwks_uri"?: string }> };
		};
		readonly sessions: { readonly origin: OriginPolicy };
	};
	readonly resource: string;
	readonly jwks?: JwksSource;
	readonly roles?: RoleSet;
}) {
	const config = yield* Effect.tryPromise({
		catch: (cause) => Object.assign(new AuthUnavailable({ message: "OAuth provider configuration failed" }), { cause }),
		try: () => options.mounted.auth.api.getOAuthServerConfig(),
	});
	const grants = yield* OauthGrants;
	const { mounted, resource } = options;
	const { auth } = mounted;
	const url = new URL(resource);
	const metadataPath = `/.well-known/oauth-protected-resource${url.pathname}` as const;
	const resourceMetadataUrl = new URL(metadataPath, url).href;
	const authorizationMetadataPath = `/.well-known/oauth-authorization-server${new URL(config.issuer).pathname.replace(/\/$/u, "")}` as const;
	const verify = accessTokenVerifier(options.jwks ?? config.jwks_uri ?? new URL("/api/auth/jwks", url).href, resource, config.issuer);
	const authenticate = Effect.fn("Mcp.authenticate")(function* (token: string | undefined) {
		const claims = yield* verify(token);
		if (Option.isNone(claims)) {
			return Option.none();
		}
		const grant = yield* grants.resolveGrant(claims.value.grant_id, claims.value.sub, claims.value.client_id);
		return Option.filter(grant, (live) => live.scopes.includes("mcp")).pipe(Option.map(({ user }) => ({ user })));
	});
	const sessions = Layer.succeed(SessionPolicy, {
		// The OAuth endpoints admit the same browser origins as the application's cookie sessions.
		origin: mounted.sessions.origin,
		...(options.roles === undefined ? {} : { roles: options.roles }),
		provider: {
			get: (headers) =>
				headers.cookie === undefined
					? authenticate(headers.authorization?.match(/^Bearer (?<token>.+)$/iu)?.groups?.token).pipe(
							Effect.catchTag("InvalidTokenClaim", () => Effect.succeed(Option.none())),
						)
					: Effect.succeed(Option.none()),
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
	return { authenticate, resourceMetadataUrl, routes, sessions };
});
