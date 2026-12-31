import type { BetterAuthOptions } from "better-auth";
import { Effect } from "effect";
import type { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { forgetDevices } from "#server/account-data/forgetDevices.ts";
import { fromStorage } from "#server/better-auth/adapters/fromStorage.ts";
import { deleteGrants, type GrantStorage } from "#server/better-auth/adapters/oauthGrants.ts";
import { endCopyLinks } from "#server/better-auth/copyLinks.ts";
import { tables } from "#server/better-auth/tables.ts";

// Whoever knew the old password or holds a lost phone may have connected a client, asked for a copy or get notifications, so a new password ends all of it, as it ends the sessions.
export function accessEnds(options: BetterAuthOptions, storage: Effect.Effect<GrantStorage, AuthUnavailable>) {
	const authTables = tables(options);
	const connectsClients = options.plugins?.some(({ id }) => id === "oauth-provider") === true;
	return Effect.fnUntraced(function* (userId: string) {
		if (connectsClients) {
			const grants = yield* storage;
			yield* fromStorage(() => deleteGrants(grants, userId));
		}
		yield* endCopyLinks(authTables, userId);
		yield* forgetDevices(userId);
	});
}
