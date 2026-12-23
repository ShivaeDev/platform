import { Effect } from "effect";
import type { McpHost } from "#test/McpHost.ts";
import type { Member } from "#test/team.ts";

export type AccountChange = "Ada bans them for good" | "Ada bans them for ten minutes" | "Ada lifts the ban" | "Ada removes the account";

export const changeAccount = Effect.fnUntraced(function* ({ auth, team }: McpHost, person: Member, change: AccountChange) {
	const headers = new Headers({ cookie: team.Ada.cookie });
	const userId = team[person].id;
	switch (change) {
		case "Ada bans them for good":
			return yield* Effect.promise(() => auth.api.banUser({ body: { userId }, headers })).pipe(Effect.asVoid);
		case "Ada bans them for ten minutes":
			return yield* Effect.promise(() => auth.api.banUser({ body: { banExpiresIn: 600, userId }, headers })).pipe(Effect.asVoid);
		case "Ada lifts the ban":
			return yield* Effect.promise(() => auth.api.unbanUser({ body: { userId }, headers })).pipe(Effect.asVoid);
		case "Ada removes the account":
			return yield* Effect.promise(() => auth.api.removeUser({ body: { userId }, headers })).pipe(Effect.asVoid);
	}
});

export const givePassword = Effect.fnUntraced(function* ({ auth, team }: McpHost, person: Member, typed: string) {
	const { id } = team[person];
	const { internalAdapter, password } = yield* Effect.promise(() => auth.$context);
	const stored = yield* Effect.promise(() => password.hash(typed));
	yield* Effect.promise(() => internalAdapter.createAccount({ accountId: id, password: stored, providerId: "credential", userId: id }));
});
