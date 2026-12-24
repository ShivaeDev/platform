import { Effect } from "effect";
import { McpClient, McpClientError, McpProtocol, McpSchema } from "effect/ai";
import { FetchHttpClient } from "effect/http";
import { ToolAnswer } from "#test/tools.ts";

const REFUSALS = new Map([
	[401, "unauthorized"],
	[403, "forbidden"],
	[503, "unavailable"],
]);

function refused(error: McpClientError.McpClientError) {
	const { reason } = error;
	if (reason instanceof McpClientError.ClosedError && reason.sessionExpired) {
		return Effect.succeed("its session is over");
	}
	const refusal = reason instanceof McpClientError.HttpError ? REFUSALS.get(reason.status) : undefined;
	if (!(reason instanceof McpClientError.HttpError) || refusal === undefined) {
		return Effect.fail(error);
	}
	const signIn = reason.wwwAuthenticate?.match(/^Bearer resource_metadata="(?<url>[^"]+)"$/u)?.groups?.url;
	return Effect.succeed(signIn === undefined ? refusal : `${refusal}, sign in through ${new URL(signIn).pathname}`);
}

// Connecting proves nothing by itself, so a client that gets in answers with who it acts for.
export const connect = Effect.fnUntraced(function* (
	url: string,
	headers: Readonly<Record<string, string>>,
	protocol: typeof McpProtocol.v2025_06_18 | typeof McpProtocol.v2026_07_28 = McpProtocol.v2026_07_28,
) {
	return yield* McpClient.make({ name: "Story client", version: "1" }).pipe(
		Effect.provideServiceEffect(McpClient.Transport, McpClient.http({ headers, protocol, url })),
		Effect.provide(FetchHttpClient.layer),
	);
});

export function callTool(client: McpClient.McpClient, name: string, parameters: Readonly<Record<string, unknown>> = {}) {
	const tool = new McpSchema.Tool({ inputSchema: { type: "object" }, name });
	return client.callTool({ arguments: parameters, schema: ToolAnswer, tool }).pipe(
		Effect.map((answer) => ("text" in answer ? answer.text : answer)),
		Effect.catchReason("McpClientError", "ToolError", ({ result }) =>
			Effect.succeed({ failed: result.content.map((content) => (content.type === "text" ? content.text : content.type)) }),
		),
		Effect.catchReason("McpClientError", "ProtocolError", (reason, error) =>
			reason.code === -32_602 && reason.description === `Tool '${name}' not found` ? Effect.succeed("no such tool") : Effect.fail(error),
		),
		Effect.catchTag("McpClientError", refused),
	);
}

export function listTools(client: McpClient.McpClient) {
	return client.listTools().pipe(
		Effect.map((tools): readonly string[] | string => tools.map(({ name }) => name)),
		Effect.catchTag("McpClientError", refused),
	);
}

export function whoami(url: string, headers: Readonly<Record<string, string>>) {
	return connect(url, headers).pipe(
		Effect.flatMap((client) => callTool(client, "whoami")),
		Effect.catchTag("McpClientError", refused),
	);
}
