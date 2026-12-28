import { DateTime, Effect } from "effect";
import { appClient, browserIdentity } from "#test/browserRpc.ts";
import type { McpHost } from "#test/McpHost.ts";
import { whoami } from "#test/mcpClient.ts";
import type { Member } from "#test/team.ts";

export function personalTokenVerbs({ baseUrl, team }: Pick<McpHost, "baseUrl" | "team">, tell: (line: string) => void) {
	const values = new Map<Member, string>();
	function app(person: Member) {
		return appClient(baseUrl, { cookie: team[person].cookie });
	}
	function bearer(person: Member) {
		return { authorization: `Bearer ${values.get(person)}` };
	}
	const tokensOf = Effect.fnUntraced(function* (person: Member) {
		return yield* (yield* app(person))("identity.personalTokens.list", undefined);
	});
	return {
		asksAppWithToken: (person: Member) => browserIdentity(baseUrl, bearer(person)),
		asksWithInventedToken: () => whoami(`${baseUrl}/mcp`, { authorization: "Bearer story_pat_invented" }),
		asksWithToken: (person: Member) => whoami(`${baseUrl}/mcp`, bearer(person)),
		makesToken: Effect.fnUntraced(function* (person: Member) {
			tell(`${person} makes a personal token`);
			const rpc = yield* app(person);
			return yield* rpc("identity.personalTokens.create", { name: "Morning briefing" }).pipe(
				Effect.map(({ value }) => {
					values.set(person, value);
					return value;
				}),
				Effect.catchTag("Forbidden", ({ message }) => Effect.succeed(message)),
			);
		}),
		revokesTokens: Effect.fnUntraced(function* (person: Member, owner: Member = person) {
			tell(`${person} revokes the tokens of ${owner}`);
			const rpc = yield* app(person);
			for (const { id } of yield* tokensOf(owner)) {
				yield* rpc("identity.personalTokens.revoke", { id });
			}
		}),
		tokens: (person: Member) =>
			Effect.map(tokensOf(person), (tokens) =>
				tokens.map(({ createdAt, name, usedAt }) => ({
					created: DateTime.formatIso(createdAt),
					name,
					used: usedAt === null ? "never" : DateTime.formatIso(usedAt),
				})),
			),
	};
}
