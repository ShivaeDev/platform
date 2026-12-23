import { Effect } from "effect";
import { decodeProviderAccountsUser } from "#server/decodeSessionUser.ts";

export const providerAccountsUser = Effect.fnUntraced(function* (value: unknown) {
	const { providerAccounts, ...user } = yield* decodeProviderAccountsUser(value);
	const accounts = yield* Effect.cached(
		Effect.map(providerAccounts, (values) => values.map(({ accountId, providerId }) => ({ accountId, providerId }))),
	);
	return { ...user, providerAccounts: accounts };
});
