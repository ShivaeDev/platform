import { Effect } from "effect";
import { aiClient } from "@shivaedev/test-kits/mcp/aiClient.ts";
import { adminTools } from "#server/adminTools.ts";
import { Access } from "#test/Access.ts";
import type { StartedHost } from "#test/AdminHost.ts";
import { type Member, TEAM } from "#test/team.ts";

// Claude, which this person connected to an app that has the admin tools and no others.
export const asksClaude = Effect.fnUntraced(function* (
	{ context }: Pick<StartedHost, "context">,
	person: Member,
	tool: "list_app_errors" | "list_failed_jobs",
) {
	const id = person.toLowerCase();
	const user = { email: `${id}@app.test`, emailVerified: true, id, name: person, permissions: Access.grants(TEAM[person]) };
	const claude = yield* Effect.provideContext(aiClient(adminTools, user), context);
	return { ...(yield* claude.calls(tool)), tools: yield* claude.tools() };
}, Effect.scoped);
