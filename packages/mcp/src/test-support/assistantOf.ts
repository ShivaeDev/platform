import { Effect } from "effect";
import { connectedAssistant } from "@shivaedev/test-kits/mcp/assistant.ts";
import type { McpHost } from "#test/McpHost.ts";
import type { Member } from "#test/team.ts";

export function assistantOf({ baseUrl, pageOrigin, team }: Pick<McpHost, "baseUrl" | "pageOrigin" | "team">, person: Member) {
	return connectedAssistant(baseUrl, {
		request: (path, init) =>
			Effect.promise(() => fetch(`${baseUrl}${path}`, { ...init, headers: { ...init?.headers, cookie: team[person].cookie, origin: pageOrigin } })),
	});
}
