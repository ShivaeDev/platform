import { Effect } from "effect";
import { Access } from "#test/Access.ts";
import type { StartedHost } from "#test/AdminHost.ts";
import { openAdminPage } from "#test/openAdminPage.tsx";
import { type Member, TEAM } from "#test/team.ts";

export const openTeamPage = Effect.fnUntraced(function* ({ team, visit }: Pick<StartedHost, "team" | "visit">, person: Member, path: string) {
	const { protocol } = yield* visit(person);
	const { session, user } = team[person];
	return yield* openAdminPage(
		{
			protocol,
			roleNames: {},
			session: { session: { id: session.id }, user: { id: user.id, permissions: Access.grants(TEAM[person]) } },
			signOut: Effect.void,
			tell: () => undefined,
		},
		path,
	);
});
