import { type Config, Effect } from "effect";
import type { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import type { ProviderAccountValue } from "#identity.ts";
import { providerFailure } from "#server/providerFailure.ts";

export interface SignInPolicy {
	readonly accounts: Config.Config<readonly ProviderAccountValue[]>;
}

export interface PolicyStorage {
	readonly adapter: {
		readonly count: (query: { readonly model: string; readonly where: Array<{ readonly field: string; readonly value: string }> }) => Promise<number>;
	};
	readonly internalAdapter: {
		readonly deleteUserSessions: (userId: string) => Promise<void>;
		readonly findAccounts: (userId: string) => Promise<readonly ProviderAccountValue[]>;
		readonly listUsers: (
			limit: number,
			offset: number,
			sortBy: { readonly direction: "asc" | "desc"; readonly field: string },
		) => Promise<readonly { readonly id: string }[]>;
	};
}

export interface SignInGate {
	readonly admits: (candidates: readonly ProviderAccountValue[]) => Effect.Effect<boolean, Config.ConfigError>;
	readonly admitsUser: (storage: PolicyStorage, userId: string) => Effect.Effect<boolean, Config.ConfigError | AuthUnavailable>;
}

export function fromStorage<A>(read: () => Promise<A>) {
	return Effect.tryPromise(read).pipe(Effect.catch((error) => providerFailure(error.cause)));
}

export function signInGate({ accounts }: SignInPolicy): SignInGate {
	const admits = Effect.fnUntraced(function* (candidates: readonly ProviderAccountValue[]) {
		const allowed = yield* accounts;
		return candidates.some(({ accountId, providerId }) => allowed.some((entry) => entry.providerId === providerId && entry.accountId === accountId));
	});
	return {
		admits,
		admitsUser: Effect.fnUntraced(function* (storage: PolicyStorage, userId: string) {
			return yield* admits(yield* fromStorage(() => storage.internalAdapter.findAccounts(userId)));
		}),
	};
}
