import { Effect, Layer, Option } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import type { RoleSet } from "@shivaedev/access/roleSet.ts";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { fetchRoute } from "@shivaedev/http/server/fetchRoute.ts";
import { admittedUser } from "@shivaedev/identity/server/better-auth/adapters/admittedUser.ts";
import { betterAuthOauthGrants, type OauthGrantAuth } from "@shivaedev/identity/server/better-auth/adapters/oauthGrants.ts";
import {
	betterAuthOauthProvider,
	type OauthResourceOptions,
	oauthAuthorizationMetadata,
} from "@shivaedev/identity/server/better-auth/adapters/oauthProvider.ts";
import { OauthGrants } from "@shivaedev/identity/server/oauthGrants.ts";
import type { OriginPolicy } from "@shivaedev/identity/server/origin.ts";
import { PersonalTokenStore } from "@shivaedev/identity/server/personal-tokens/service.ts";
import { providerFailure } from "@shivaedev/identity/server/providerFailure.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { accessTokenVerifier, type SigningAuth } from "#adapters/accessTokenVerifier.ts";
import { type AnyAudience, type McpOptions, mcpRoutes } from "#server/routes.ts";

const MCP_PATH = "/mcp";

// A program that nobody knows yet introduces itself, its person signs in and answers on `consentPage`, and it stays connected.
export function mcpProvider({ schema }: Pick<OauthResourceOptions, "schema"> = {}): ReturnType<typeof betterAuthOauthProvider> {
	return betterAuthOauthProvider({
		allowDynamicClientRegistration: true,
		allowPublicClientPrelogin: true,
		allowUnauthenticatedClientRegistration: true,
		clientRegistrationDefaultApplicationType: "infer",
		consentPage: "/consent",
		grantTypes: ["authorization_code", "refresh_token"],
		loginPage: "/sign-in",
		resourcePath: MCP_PATH,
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
}

export const betterAuthMcp = Effect.fn("Mcp.betterAuthMcp")(function* <TAudience extends AnyAudience>(options: BetterAuthMcpOptions<TAudience>) {
	const config = yield* Effect.tryPromise({
		catch: (cause) => Object.assign(new AuthUnavailable({ message: "OAuth provider configuration failed" }), { cause }),
		try: () => options.mounted.auth.api.getOAuthServerConfig(),
	});
	const { audiences, instructions, mounted, name, version } = options;
	const grants = betterAuthOauthGrants(mounted);
	const { resolveGrant } = yield* OauthGrants.pipe(Effect.provide(grants));
	const { auth } = mounted;
	const admitted = admittedUser(mounted);
	const personalTokens = yield* Effect.serviceOption(PersonalTokenStore);
	const { origin, roles } = mounted.sessions;
	const { origin: address } = yield* publicOrigin;
	const resource = `${address}${MCP_PATH}`;
	const metadataPath = `/.well-known/oauth-protected-resource${MCP_PATH}` as const;
	const authorizationMetadataPath = `/.well-known/oauth-authorization-server${new URL(config.issuer).pathname.replace(/\/$/u, "")}` as const;
	const verify = accessTokenVerifier(auth, resource, config.issuer);
	const authenticate = Effect.fn("Mcp.authenticate")(function* (authorization: string | undefined) {
		const token = /^Bearer (?<token>.+)$/iu.exec(authorization ?? "")?.groups?.token;
		if (token === undefined) {
			return Option.none();
		}
		if (Option.isSome(personalTokens) && (yield* personalTokens.value.recognizes(token))) {
			const used = yield* personalTokens.value.use(token).pipe(Effect.catch(providerFailure));
			if (Option.isNone(used)) {
				return Option.none();
			}
			const { owner, ...program } = used.value;
			return Option.map(yield* admitted(owner), (session) => ({ ...session, program }));
		}
		const claims = yield* verify(token);
		if (Option.isNone(claims)) {
			return Option.none();
		}
		const grant = yield* resolveGrant(claims.value.grantId, claims.value.sub, claims.value.clientId);
		return Option.filter(grant, (live) => live.scopes.includes("mcp"));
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
	const endpoint = mcpRoutes({ audiences, instructions, name, path: MCP_PATH, resourceMetadataUrl: `${address}${metadataPath}`, version }).pipe(
		HttpRouter.provideRequest(sessions),
	);
	return { grants, routes: Layer.mergeAll(metadata, endpoint) };
});
