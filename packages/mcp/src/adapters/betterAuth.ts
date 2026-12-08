import { isAPIError } from "better-auth/api";
import { verifyJwsAccessToken } from "better-auth/oauth2";
import { Effect, Layer, Option } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import type { RoleSet } from "@shivaedev/access/roleSet.ts";
import { redact } from "@shivaedev/errors/redact.ts";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import {
	betterAuthOauthProvider,
	type OauthResourceOptions,
	oauthAuthorizationMetadata,
} from "@shivaedev/identity/server/better-auth/adapters/oauthProvider.ts";
import { OauthGrants } from "@shivaedev/identity/server/oauthGrants.ts";
import type { OriginPolicy } from "@shivaedev/identity/server/origin.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { InvalidTokenClaim } from "#InvalidTokenClaim.ts";

type JwksSource = Parameters<typeof verifyJwsAccessToken>[1]["jwksFetch"];

const INVALID_TOKEN_ERRORS = new Set([
	"ERR_JWT_EXPIRED",
	"ERR_JWT_CLAIM_VALIDATION_FAILED",
	"ERR_JWT_INVALID",
	"ERR_JWS_INVALID",
	"ERR_JWS_SIGNATURE_VERIFICATION_FAILED",
	"ERR_JWKS_NO_MATCHING_KEY",
	"ERR_JOSE_ALG_NOT_ALLOWED",
	"ERR_JOSE_NOT_SUPPORTED",
]);

function verificationFailure(cause: unknown): Effect.Effect<Option.Option<never>, AuthUnavailable | InvalidTokenClaim> {
	const claim = cause instanceof Error ? Reflect.get(cause, "claim") : undefined;
	if (
		cause instanceof InvalidTokenClaim
		|| (cause instanceof Error
			&& ["ERR_JWT_CLAIM_VALIDATION_FAILED", "ERR_JWT_EXPIRED"].includes(String(Reflect.get(cause, "code")))
			&& typeof claim === "string")
	) {
		const failure = cause instanceof InvalidTokenClaim ? cause : new InvalidTokenClaim({ claim });
		return Effect.logWarning(failure.message).pipe(Effect.andThen(Effect.fail(failure)));
	}
	if (
		(isAPIError(cause) && (cause.status === "UNAUTHORIZED" || cause.status === "FORBIDDEN"))
		|| (cause instanceof Error && INVALID_TOKEN_ERRORS.has(String(Reflect.get(cause, "code"))))
	) {
		return Effect.succeed(Option.none());
	}
	return Effect.logError("MCP authentication verification failed", redact(cause)).pipe(
		Effect.andThen(Effect.fail(new AuthUnavailable({ message: "Authentication is temporarily unavailable" }))),
	);
}

function requiredClaim(value: unknown, claim: string) {
	if (typeof value !== "string" || value.trim() === "") {
		throw new InvalidTokenClaim({ claim });
	}
	return value;
}

function accessTokenVerifier(jwks: JwksSource, audience: string, issuer: string) {
	return (token: string | undefined) => {
		if (!token) {
			return Effect.succeed(Option.none());
		}
		return Effect.tryPromise(async () => {
			const claims = await verifyJwsAccessToken(token, { jwksFetch: jwks, verifyOptions: { audience, issuer } });
			const sub = requiredClaim(claims.sub, "sub");
			const clientId = requiredClaim(claims.client_id, "client_id");
			const grantId = requiredClaim(claims.grant_id, "grant_id");
			if (typeof claims.scope !== "string" || !claims.scope.split(" ").includes("mcp")) {
				throw new InvalidTokenClaim({ claim: "scope" });
			}
			if (claims.cnf !== undefined) {
				throw new InvalidTokenClaim({ claim: "cnf" });
			}
			return { ...claims, "client_id": clientId, "grant_id": grantId, sub };
		}).pipe(
			Effect.map(Option.some),
			Effect.catch(({ cause }) => verificationFailure(cause)),
		);
	};
}

export function mcpProvider({ scopes = ["mcp"], ...options }: OauthResourceOptions): ReturnType<typeof betterAuthOauthProvider> {
	return betterAuthOauthProvider({ ...options, scopes });
}

export const betterAuthMcp = Effect.fn("Mcp.betterAuthMcp")(function* (options: {
	readonly auth: {
		readonly api: { readonly "getOAuthServerConfig": () => Promise<{ readonly issuer: string; readonly "jwks_uri"?: string }> };
	};
	readonly resource: string;
	readonly jwks?: JwksSource;
	readonly origin: OriginPolicy;
	readonly roles?: RoleSet;
}) {
	const config = yield* Effect.tryPromise({
		catch: (cause) => Object.assign(new AuthUnavailable({ message: "OAuth provider configuration failed" }), { cause }),
		try: () => options.auth.api.getOAuthServerConfig(),
	});
	const grants = yield* OauthGrants;
	const { auth, resource } = options;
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
		origin: options.origin,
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
	const authorizationMetadata = Effect.fn("Mcp.authorizationMetadata")(function* () {
		const request = yield* HttpServerRequest.HttpServerRequest;
		const web = yield* HttpServerRequest.toWeb(request);
		return HttpServerResponse.setHeader(HttpServerResponse.fromWeb(yield* oauthAuthorizationMetadata(auth, web)), "cache-control", "no-store");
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
			yield* router.add("GET", authorizationMetadataPath, authorizationMetadata());
		}),
	);
	return { authenticate, resourceMetadataUrl, routes, sessions };
});
