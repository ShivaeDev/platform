import { Effect, Layer, Schema } from "effect";
import { McpClient, type McpClientError, McpProtocol, McpSchema } from "effect/ai";
import { FetchHttpClient } from "effect/http";
import { ownFetch } from "#mcp/adapters/ownFetch.ts";
import type { ToolAnswer } from "#mcp/aiClient.ts";
import { toolText } from "#mcp/toolText.ts";

const CALLBACK = "http://127.0.0.1:33418/callback";
// The example pair of the PKCE standard, RFC 7636.
const CHALLENGE = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";
const VERIFIER = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";

const Resource = Schema.Struct({ resource: Schema.String });
const Registered = Schema.Struct({ clientId: Schema.String }).pipe(Schema.encodeKeys({ clientId: "client_id" }));
const SentTo = Schema.Struct({ url: Schema.String });
const Issued = Schema.Struct({ accessToken: Schema.String }).pipe(Schema.encodeKeys({ accessToken: "access_token" }));

export interface AssistantOwner {
	readonly request: (
		path: string,
		init?: { readonly body?: string; readonly headers?: Record<string, string>; readonly method?: string },
	) => Effect.Effect<Response, unknown>;
}

const ask = Effect.fnUntraced(function* <A>(
	schema: Schema.Decoder<A>,
	owner: AssistantOwner,
	...[path, init]: Parameters<AssistantOwner["request"]>
) {
	const response = yield* owner.request(path, init).pipe(Effect.orDie);
	const body = yield* Effect.promise(() => response.text());
	return yield* Schema.decodeUnknownEffect(Schema.fromJsonString(schema))(body).pipe(
		Effect.catch(() => Effect.die(`${path.split("?")[0]} answered ${response.status}: ${body}`)),
	);
});

function json(body: object) {
	return { body: JSON.stringify(body), headers: { accept: "application/json", "content-type": "application/json" }, method: "POST" };
}

export const assistantAsks = Effect.fn("TestKits.assistantAsks")(function* (owner: AssistantOwner) {
	const { resource } = yield* ask(Resource, owner, "/.well-known/oauth-protected-resource/mcp");
	const registration = {
		"client_name": "Claude",
		"grant_types": ["authorization_code", "refresh_token"],
		"redirect_uris": [CALLBACK],
		"response_types": ["code"],
		"token_endpoint_auth_method": "none",
	};
	const { clientId } = yield* ask(Registered, owner, "/api/auth/oauth2/register", json(registration));
	const query = new URLSearchParams({
		"client_id": clientId,
		"code_challenge": CHALLENGE,
		"code_challenge_method": "S256",
		"redirect_uri": CALLBACK,
		resource,
		"response_type": "code",
		scope: "mcp offline_access",
		state: "story",
	});
	const { url } = yield* ask(SentTo, owner, `/api/auth/oauth2/authorize?${query}`, { headers: { accept: "application/json" } });
	const { pathname, search } = new URL(url, resource);
	return { clientId, page: `${pathname}${search}`, resource };
});

const allows = Effect.fnUntraced(function* (owner: AssistantOwner, { clientId, page, resource }: Effect.Success<ReturnType<typeof assistantAsks>>) {
	const consent = json({ accept: true, "oauth_query": page.slice(page.indexOf("?") + 1) });
	const { url } = yield* ask(SentTo, owner, "/api/auth/oauth2/consent", consent);
	const form = new URLSearchParams({
		"client_id": clientId,
		code: new URL(url).searchParams.get("code") ?? "",
		"code_verifier": VERIFIER,
		"grant_type": "authorization_code",
		"redirect_uri": CALLBACK,
		resource,
	});
	const { accessToken } = yield* ask(Issued, owner, "/api/auth/oauth2/token", {
		body: form.toString(),
		headers: { "content-type": "application/x-www-form-urlencoded" },
		method: "POST",
	});
	return accessToken;
});

function refusal({ reason }: McpClientError.McpClientError) {
	return { refused: (reason._tag === "ProtocolError" ? reason.description : undefined) ?? reason.message };
}

export const connectedAssistant = Effect.fn("TestKits.connectedAssistant")(function* (baseUrl: string, owner: AssistantOwner) {
	const asked = yield* assistantAsks(owner);
	const authorization = `Bearer ${yield* allows(owner, asked)}`;
	const client = yield* McpClient.make({ name: "Claude", version: "1" }).pipe(
		Effect.provideServiceEffect(
			McpClient.Transport,
			McpClient.http({ headers: { authorization }, protocol: McpProtocol.v2026_07_28, url: `${baseUrl}/mcp` }),
		),
		Effect.provide(FetchHttpClient.layer.pipe(Layer.provide(ownFetch))),
	);
	return {
		calls: (tool: string, parameters: Readonly<Record<string, unknown>> = {}): Effect.Effect<ToolAnswer> =>
			client.callTool({ arguments: parameters, tool: new McpSchema.Tool({ inputSchema: { type: "object" }, name: tool }) }).pipe(
				Effect.map((result) => (result.isError === true ? { refused: toolText(result) } : { answer: result.structuredContent ?? toolText(result) })),
				Effect.catchTag("McpClientError", (error) => Effect.succeed(refusal(error))),
			),
		clientId: asked.clientId,
		tools: () => Effect.map(client.listTools(), (tools) => tools.map((tool) => tool.name)),
	};
});
