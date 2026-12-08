import { createServer } from "node:http";
import { getMigrations } from "better-auth/db/migration";
import { admin, jwt } from "better-auth/plugins";
import { ConfigProvider, Effect, Layer } from "effect";
import { HttpRouter } from "effect/http";
import { betterAuthDatabase } from "@shivaedev/identity/server/better-auth/adapters/database.ts";
import { betterAuthOauthGrants } from "@shivaedev/identity/server/better-auth/adapters/oauthGrants.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { trustedOrigins } from "@shivaedev/identity/server/trustedOrigins.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { loopbackServer } from "@shivaedev/test-story/server/adapters/loopback.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { betterAuthMcp, mcpProvider } from "#adapters/betterAuth.ts";
import { mcpRoutes } from "#routes.ts";
import { admissionPolicy } from "#test/admissionPolicy.ts";
import { BrowserApi, browserHandlers } from "#test/browserRpc.ts";
import { hashGrantToken } from "#test/hashGrantToken.ts";
import { jwksEndpoint } from "#test/jwksEndpoint.ts";
import { tokenSigner } from "#test/tokenSigner.ts";
import { audiences, Roles } from "#test/tools.ts";

// The application words its outages once, through appModules, as a generated server does.
export const STORY_WORDING = { message: "Story app hit a snag.", unavailable: "Story app is busy. Try again soon." };
export const POLICY_ONLY_ORIGIN = "https://policy-only.mcp.test";
export const TRANSPORT_ONLY_ORIGIN = "https://transport-only.mcp.test";

export interface HostOptions {
	readonly inProcess?: boolean;
	readonly issuerPath?: string;
	readonly withAdmission?: boolean;
}

export const startHost = Effect.fnUntraced(function* ({ inProcess, withAdmission, issuerPath }: HostOptions) {
	const admission = yield* admissionPolicy;
	const pool = yield* betterAuthDatabase();
	const port = Number(new URL(yield* Effect.scoped(loopbackServer(createServer()))).port);
	const baseUrl = `http://127.0.0.1:${port}`;
	const publicUrl = inProcess ? "https://mcp.story.test" : baseUrl;
	const resource = `${publicUrl}/mcp`;
	const options = {
		"baseURL": { allowedHosts: ["127.0.0.1:*", "mcp.story.test"], fallback: publicUrl },
		database: pool,
		emailAndPassword: { enabled: true },
		logger: { disabled: true },
		plugins: [
			admin(),
			jwt(issuerPath === undefined ? {} : { jwt: { issuer: `${publicUrl}${issuerPath}` } }),
			mcpProvider({
				allowDynamicClientRegistration: true,
				allowUnauthenticatedClientRegistration: true,
				consentPage: "/consent",
				loginPage: "/login",
				resource,
				scopes: ["mcp", "offline_access"],
				storeTokens: { hash: hashGrantToken },
			}),
		],
		trustedOrigins: [baseUrl],
	};
	yield* Effect.promise(async () => (await getMigrations(options)).runMigrations());
	const mounted = yield* betterAuthMount({ defaultRole: "user", options, roles: Roles }, withAdmission ? { signIn: admission.policy } : {}).pipe(
		Effect.provide(memoryStore),
		Effect.provide(
			ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "BETTER_AUTH_SECRET": "mcp-story-secret-with-at-least-thirty-two-characters" } })),
		),
	);
	const grants = betterAuthOauthGrants({ admitsUser: mounted.admitsUser, auth: mounted.auth });
	const tokens = tokenSigner();
	const jwks = jwksEndpoint(mounted.auth, tokens.jwk, yield* logRecorder);
	const oauth = yield* betterAuthMcp({
		auth: mounted.auth,
		...(inProcess ? { jwks: jwks.keys } : {}),
		origin: trustedOrigins({ allow: [baseUrl, POLICY_ONLY_ORIGIN], missing: "allow" }),
		resource,
		roles: Roles,
	}).pipe(Effect.provide(grants));
	const modules = yield* appModules([], { wording: STORY_WORDING });
	yield* Layer.build(
		appHost({
			config: { port },
			group: BrowserApi,
			handlers: browserHandlers,
			routes: Layer.mergeAll(
				jwks.routes,
				mounted.routes,
				oauth.routes,
				mcpRoutes({
					allowedOrigins: [baseUrl, TRANSPORT_ONLY_ORIGIN],
					audiences,
					name: "Story app",
					path: "/mcp",
					resourceMetadataUrl: oauth.resourceMetadataUrl,
					version: "1",
				}).pipe(HttpRouter.provideRequest(oauth.sessions)),
			),
			services: modules.services,
			sessions: Layer.succeed(SessionPolicy, { ...mounted.sessions, origin: () => true }),
		}).pipe(Layer.provide(jwks.logger)),
	);
	return {
		admission: admission.state,
		auth: mounted.auth,
		baseUrl,
		grants,
		issuer: `${publicUrl}${issuerPath ?? "/api/auth"}`,
		jwks,
		oauth,
		resource,
		signToken: tokens.sign,
	};
});
