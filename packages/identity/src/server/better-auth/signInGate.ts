import { type Config, Effect } from "effect";
import type { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import type { ProviderAccountValue } from "#identity.ts";
import { fromStorage } from "#server/better-auth/adapters/fromStorage.ts";

export interface SignInPolicy {
	readonly accounts: Config.Config<readonly ProviderAccountValue[]>;
}

export interface PolicyStorage {
	readonly internalAdapter: {
		readonly deleteUserSessions: (userId: string) => Promise<void>;
		readonly findAccounts: (userId: string) => Promise<readonly ProviderAccountValue[]>;
	};
}

export interface SignInGate {
	readonly admits: (candidates: readonly ProviderAccountValue[]) => Effect.Effect<boolean, Config.ConfigError>;
	readonly admitsUser: (userId: string) => Effect.Effect<boolean, Config.ConfigError | AuthUnavailable>;
}

// The list is read once at the start, so that a wrong one stops the server and not the first person.
export const signInGate = Effect.fnUntraced(function* ({ accounts }: SignInPolicy, storage: Effect.Effect<PolicyStorage, AuthUnavailable>) {
	yield* accounts;
	const admits = Effect.fnUntraced(function* (candidates: readonly ProviderAccountValue[]) {
		const allowed = yield* accounts;
		return candidates.some(({ accountId, providerId }) => allowed.some((entry) => entry.providerId === providerId && entry.accountId === accountId));
	});
	const gate: SignInGate = {
		admits,
		admitsUser: Effect.fnUntraced(function* (userId: string) {
			const { internalAdapter } = yield* storage;
			return yield* admits(yield* fromStorage(() => internalAdapter.findAccounts(userId)));
		}),
	};
	return gate;
});
