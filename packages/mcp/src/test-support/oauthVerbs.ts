import { createHash } from "node:crypto";
import { Effect } from "effect";
import { type Engine, person } from "#test/host.ts";
import { type ClientAuthMethod, registerClient } from "#test/registerClient.ts";

function verifier(client: string) {
	return `mcp-story-pkce-verifier-long-enough-for-sha256-${client}`;
}
const CALLBACK = "http://localhost:8123/callback";

interface Redirection {
	readonly url?: string;
}

interface Tokens {
	readonly "access_token"?: string;
	readonly "refresh_token"?: string;
}

function flow(engine: Engine, client: string) {
	const registered = engine.flows.get(client);
	if (registered === undefined) {
		throw new Error(`${client} has not registered`);
	}
	return registered;
}

function step<A>(line: string, tell: (line: string) => void, run: () => Promise<A>) {
	return Effect.suspend(() => {
		tell(line);
		return Effect.promise(run);
	});
}

export function oauthVerbs(engine: Engine, tell: (line: string) => void) {
	const auth = `${engine.baseUrl}/api/auth`;
	function sentByClient(contentType: string) {
		return { "content-type": contentType, ...(engine.clientOrigin === undefined ? {} : { origin: engine.clientOrigin }) };
	}
	function headersOf(client: string) {
		const { basic } = flow(engine, client);
		return { ...sentByClient("application/x-www-form-urlencoded"), ...(basic === undefined ? {} : { authorization: basic }) };
	}
	async function registers(client: string, offline: boolean, authMethod: ClientAuthMethod) {
		const registered = await registerClient(`${auth}/oauth2/register`, sentByClient("application/json"), { authMethod, callback: CALLBACK, offline });
		engine.flows.set(client, { ...registered, offline });
	}
	return {
		authorizes: (name: string, client = name) =>
			step(`${name} authorizes ${client} in the browser`, tell, async () => {
				const query = new URLSearchParams({
					"client_id": flow(engine, client).clientId,
					"code_challenge": createHash("sha256").update(verifier(client)).digest("base64url"),
					"code_challenge_method": "S256",
					"redirect_uri": CALLBACK,
					resource: engine.resource,
					"response_type": "code",
					scope: flow(engine, client).offline ? "mcp offline_access" : "mcp",
					state: `state-${client}`,
				});
				const response = await fetch(`${auth}/oauth2/authorize?${query}`, {
					headers: { accept: "application/json", cookie: person(engine, name).cookie },
					redirect: "manual",
				});
				const body = await response.text();
				const { url = "" }: Redirection = response.ok ? JSON.parse(body) : {};
				const consentPage = new URL(url, engine.baseUrl);
				if (consentPage.pathname !== "/consent") {
					throw new Error(`Authorization did not lead to the consent page: ${response.status} ${body}`);
				}
				flow(engine, client).consentQuery = consentPage.search.slice(1);
			}),
		consents: (name: string, client = name) =>
			step(`${name} grants ${client} consent`, tell, async () => {
				const response = await fetch(`${auth}/oauth2/consent`, {
					body: JSON.stringify({ accept: true, "oauth_query": flow(engine, client).consentQuery }),
					headers: { "content-type": "application/json", cookie: person(engine, name).cookie, origin: engine.baseUrl },
					method: "POST",
					redirect: "manual",
				});
				const body = await response.text();
				const { url = CALLBACK }: Redirection = response.ok ? JSON.parse(body) : {};
				const code = new URL(url).searchParams.get("code");
				if (code === null) {
					throw new Error(`Consent returned no authorization code: ${response.status} ${body}`);
				}
				flow(engine, client).code = code;
			}),
		exchangesCode: (client: string) =>
			step(`${client} exchanges the code and its PKCE verifier for an access token`, tell, async () => {
				const response = await fetch(`${auth}/oauth2/token`, {
					body: new URLSearchParams({
						"client_id": flow(engine, client).clientId,
						code: flow(engine, client).code ?? "",
						"code_verifier": verifier(client),
						"grant_type": "authorization_code",
						"redirect_uri": CALLBACK,
						resource: engine.resource,
					}),
					headers: headersOf(client),
					method: "POST",
				});
				const body = await response.text();
				const { "access_token": token, "refresh_token": refresh }: Tokens = response.ok ? JSON.parse(body) : {};
				if (token === undefined) {
					throw new Error(`The code exchange returned no access token: ${response.status} ${body}`);
				}
				engine.tokens.set(client, token);
				engine.clientIds.set(client, flow(engine, client).clientId);
				if (refresh !== undefined) {
					engine.refreshTokens.set(client, refresh);
				}
			}),
		registersClient: (client: string, offline = false) =>
			step(`${client} registers its callback with the authorization server`, tell, () => registers(client, offline, "none")),
		registersClientWithSecret: (client: string) =>
			step(`${client} registers its callback with the authorization server and gets a secret`, tell, () =>
				registers(client, false, "client_secret_basic"),
			),
	};
}
