import { Effect } from "effect";
import type { StartedHost } from "#test/AdminHost.ts";
import { openAdminPage } from "#test/openAdminPage.ts";
import { rememberedSession } from "#test/rememberedSession.ts";
import { type Member, TEAM } from "#test/team.ts";

export const openTeamPage = Effect.fnUntraced(function* ({ team, visit }: Pick<StartedHost, "team" | "visit">, person: Member, path: string) {
	const { protocol } = yield* visit(person);
	return yield* openAdminPage(
		{
			protocol,
			roleNames: {},
			session: rememberedSession(person, team[person].session.id, TEAM[person]),
			signOut: Effect.void,
			tell: () => undefined,
		},
		path,
	);
});
