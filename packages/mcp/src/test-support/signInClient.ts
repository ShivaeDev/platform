import { createHash } from "node:crypto";
import { Effect, Schema } from "effect";
import type { McpHost } from "#test/McpHost.ts";
import type { Member } from "#test/team.ts";

const VERIFIER = "mcp-story-pkce-verifier-long-enough-for-sha256";
const MAY_BE_STORED = "may be stored";
const CALLBACK = "http://localhost:8123/callback";

const ResourceDocument = Schema.Struct({
	authorizationServers: Schema.NonEmptyArray(Schema.String),
	resource: Schema.String,
	scopesSupported: Schema.Array(Schema.String),
}).pipe(Schema.encodeKeys({ authorizationServers: "authorization_servers", scopesSupported: "scopes_supported" }));
const ServerDocument = Schema.Struct({
	authorizationEndpoint: Schema.String,
	registrationEndpoint: Schema.String,
	tokenEndpoint: Schema.String,
}).pipe(
	Schema.encodeKeys({
		authorizationEndpoint: "authorization_endpoint",
		registrationEndpoint: "registration_endpoint",
		tokenEndpoint: "token_endpoint",
	}),
);
const Registered = Schema.Struct({ clientId: Schema.String, clientSecret: Schema.optionalKey(Schema.String) }).pipe(
	Schema.encodeKeys({ clientId: "client_id", clientSecret: "client_secret" }),
);
const Tokens = Schema.Struct({ accessToken: Schema.String, refreshToken: Schema.optionalKey(Schema.String) }).pipe(
	Schema.encodeKeys({ accessToken: "access_token", refreshToken: "refresh_token" }),
);

const Next = Schema.Struct({ url: Schema.String });

export interface ClientKind {
	readonly callback?: string;
	readonly name?: string | null;
	readonly offline?: boolean;
	readonly origin?: string;
	readonly secret?: boolean;
}

export interface SignedInClient {
	readonly clientId: string;
	readonly documents: Readonly<Record<string, string>>;
	readonly refreshToken: string | undefined;
	readonly token: string;
	readonly tokenEndpoint: string;
}

// An app whose public address nothing serves is still reached at the address it listens on.
function reach({ baseUrl, publicUrl }: McpHost, url: string) {
	return url.replace(publicUrl, baseUrl);
}

const ask = Effect.fnUntraced(function* <A>(schema: Schema.Decoder<A>, url: string | Request, init?: RequestInit) {
	const response = yield* Effect.promise(() => fetch(url, { redirect: "manual", ...init }));
	const body = yield* Effect.promise(() => response.text());
	if (!response.ok) {
		return yield* Effect.die(`${typeof url === "string" ? url : url.url} answered ${response.status}: ${body}`);
	}
	return {
		answer: yield* Schema.decodeUnknownEffect(Schema.fromJsonString(schema))(body).pipe(Effect.orDie),
		caching: response.headers.get("cache-control") ?? MAY_BE_STORED,
	};
});

const discover = Effect.fnUntraced(function* (host: McpHost) {
	const refusal = yield* Effect.promise(() => fetch(`${host.baseUrl}/mcp`, { method: "POST" }));
	const pointer = refusal.headers.get("www-authenticate")?.match(/^Bearer resource_metadata="(?<url>[^"]+)"$/u)?.groups?.url;
	if (pointer === undefined) {
		return yield* Effect.die(`The endpoint answered ${refusal.status} without saying where to sign in`);
	}
	const resource = yield* ask(ResourceDocument, reach(host, pointer));
	const [issuer] = resource.answer.authorizationServers;
	const { origin, pathname } = new URL(issuer);
	const server = yield* ask(ServerDocument, reach(host, `${origin}/.well-known/oauth-authorization-server${pathname}`));
	return {
		documents: {
			"authorization server": server.caching,
			"protected resource": resource.caching,
			refusal: refusal.headers.get("cache-control") ?? MAY_BE_STORED,
		},
		resource: resource.answer,
		server: server.answer,
	};
});

function registration(
	endpoint: string,
	{ callback = CALLBACK, name = "Story client", offline = false, origin, secret = false }: ClientKind,
	demands: object = {},
) {
	return new Request(endpoint, {
		body: JSON.stringify({
			...demands,
			"application_type": "native",
			...(name === null ? {} : { "client_name": name }),
			"grant_types": offline ? ["authorization_code", "refresh_token"] : ["authorization_code"],
			"redirect_uris": [callback],
			"response_types": ["code"],
			scope: offline ? "mcp offline_access" : "mcp",
			"token_endpoint_auth_method": secret ? "client_secret_basic" : "none",
		}),
		headers: { "content-type": "application/json", ...(origin === undefined ? {} : { origin }) },
		method: "POST",
	});
}

export const registerUnasked = Effect.fnUntraced(function* (host: McpHost) {
	const { server } = yield* discover(host);
	const request = registration(reach(host, server.registrationEndpoint), {}, { "skip_consent": true });
	const response = yield* Effect.promise(() => fetch(request));
	return `${response.status} ${yield* Effect.promise(() => response.text())}`;
});

export const pageFor = Effect.fnUntraced(function* (host: McpHost, authorization: URL, person?: Member) {
	const cookie = person === undefined ? {} : { cookie: host.team[person].cookie };
	const asked = yield* ask(Next, authorization.href, { headers: { accept: "application/json", ...cookie } });
	return new URL(asked.answer.url, host.baseUrl);
});

function consentTo(host: McpHost, person: Member, page: URL) {
	return new Request(`${host.baseUrl}/api/auth/oauth2/consent`, {
		body: JSON.stringify({ accept: true, "oauth_query": page.search.slice(1) }),
		headers: { "content-type": "application/json", cookie: host.team[person].cookie, origin: host.pageOrigin },
		method: "POST",
	});
}

export const allowUnasked = Effect.fnUntraced(function* (host: McpHost, person: Member, page: URL) {
	const response = yield* Effect.promise(() => fetch(consentTo(host, person, page)));
	return `${response.status} ${yield* Effect.promise(() => response.text())}`;
});

const consent = Effect.fnUntraced(function* (host: McpHost, person: Member, authorization: URL) {
	const allowed = yield* ask(Next, consentTo(host, person, yield* pageFor(host, authorization, person)));
	return allowed.answer.url;
});

// A client on its way to an access token, from nothing but the endpoint's address. It waits for the address that the person's answer leads to.
export const startSignIn = Effect.fnUntraced(function* (host: McpHost, kind: ClientKind = {}, registered?: string) {
	const { documents, resource, server } = yield* discover(host);
	const client =
		registered === undefined
			? (yield* ask(Registered, registration(reach(host, server.registrationEndpoint), kind))).answer
			: { clientId: registered, clientSecret: undefined };
	const callback = kind.callback ?? CALLBACK;
	const authorization = new URL(reach(host, server.authorizationEndpoint));
	authorization.search = new URLSearchParams({
		"client_id": client.clientId,
		"code_challenge": createHash("sha256").update(VERIFIER).digest("base64url"),
		"code_challenge_method": "S256",
		"redirect_uri": callback,
		resource: resource.resource,
		"response_type": "code",
		scope: [...resource.scopesSupported, ...(kind.offline === true ? ["offline_access"] : [])].join(" "),
		state: "story-state",
	}).toString();
	const tokenEndpoint = reach(host, server.tokenEndpoint);
	const finish = Effect.fnUntraced(function* (answeredAt: string): Effect.fn.Return<SignedInClient> {
		const { answer } = yield* ask(Tokens, tokenEndpoint, {
			body: new URLSearchParams({
				"client_id": client.clientId,
				code: new URL(answeredAt).searchParams.get("code") ?? "",
				"code_verifier": VERIFIER,
				"grant_type": "authorization_code",
				"redirect_uri": callback,
				resource: resource.resource,
			}),
			headers: {
				...(kind.origin === undefined ? {} : { origin: kind.origin }),
				...(client.clientSecret === undefined
					? {}
					: { authorization: `Basic ${Buffer.from(`${client.clientId}:${client.clientSecret}`).toString("base64")}` }),
			},
			method: "POST",
		});
		return { clientId: client.clientId, documents, refreshToken: answer.refreshToken, token: answer.accessToken, tokenEndpoint };
	});
	return { authorization, finish };
});

export const signInClient = Effect.fnUntraced(function* (host: McpHost, person: Member, kind: ClientKind = {}, registered?: string) {
	const { authorization, finish } = yield* startSignIn(host, kind, registered);
	return yield* finish(yield* consent(host, person, authorization));
});
