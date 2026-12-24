import { Effect, Layer, Option } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import type { RoleSet } from "@shivaedev/access/roleSet.ts";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { fetchRoute } from "@shivaedev/http/server/fetchRoute.ts";
import { betterAuthOauthGrants, type OauthGrantAuth } from "@shivaedev/identity/server/better-auth/adapters/oauthGrants.ts";
import {
	betterAuthOauthProvider,
	type OauthResourceOptions,
	oauthAuthorizationMetadata,
} from "@shivaedev/identity/server/better-auth/adapters/oauthProvider.ts";
import { OauthGrants } from "@shivaedev/identity/server/oauthGrants.ts";
import type { OriginPolicy } from "@shivaedev/identity/server/origin.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { accessTokenVerifier, type SigningAuth } from "#adapters/accessTokenVerifier.ts";
import { type AnyAudience, type McpOptions, mcpRoutes } from "#server/routes.ts";

// A program that nobody knows yet introduces itself, its person signs in and answers on `consentPage`, and it stays connected.
export function mcpProvider({ resource, schema }: Pick<OauthResourceOptions, "resource" | "schema">): ReturnType<typeof betterAuthOauthProvider> {
	return betterAuthOauthProvider({
		allowDynamicClientRegistration: true,
		allowPublicClientPrelogin: true,
		allowUnauthenticatedClientRegistration: true,
		clientRegistrationDefaultApplicationType: "infer",
		consentPage: "/consent",
		grantTypes: ["authorization_code", "refresh_token"],
		loginPage: "/sign-in",
		resource,
		...(schema === undefined ? {} : { schema }),
		scopes: ["mcp", "offline_access"],
	});
}

export interface BetterAuthMcpOptions<TAudience extends AnyAudience>
	extends Pick<McpOptions<TAudience>, "audiences" | "instructions" | "name" | "version"> {
	readonly mounted: {
		readonly admitsUser: (userId: string) => Effect.Effect<boolean, AuthUnavailable>;
		readonly auth: OauthGrantAuth & SigningAuth & { readonly api: { readonly "getOAuthServerConfig": () => Promise<{ readonly issuer: string }> } };
		readonly sessions: { readonly origin: OriginPolicy; readonly roles?: RoleSet };
	};
	readonly resource: string;
}

export const betterAuthMcp = Effect.fn("Mcp.betterAuthMcp")(function* <TAudience extends AnyAudience>(options: BetterAuthMcpOptions<TAudience>) {
	const config = yield* Effect.tryPromise({
		catch: (cause) => Object.assign(new AuthUnavailable({ message: "OAuth provider configuration failed" }), { cause }),
		try: () => options.mounted.auth.api.getOAuthServerConfig(),
	});
	const { audiences, instructions, mounted, name, resource, version } = options;
	const grants = betterAuthOauthGrants(mounted);
	const { resolveGrant } = yield* OauthGrants.pipe(Effect.provide(grants));
	const { auth } = mounted;
	const { origin, roles } = mounted.sessions;
	const url = new URL(resource);
	const path = `/${url.pathname.slice(1)}` as const;
	const metadataPath = `/.well-known/oauth-protected-resource${path}` as const;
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
		const grant = yield* resolveGrant(claims.value.grantId, claims.value.sub, claims.value.clientId);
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
	const metadata = HttpRouter.use((router) =>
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
	const endpoint = mcpRoutes({ audiences, instructions, name, path, resourceMetadataUrl, version }).pipe(HttpRouter.provideRequest(sessions));
	return { grants, routes: Layer.mergeAll(metadata, endpoint) };
});
