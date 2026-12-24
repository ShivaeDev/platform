import { Effect } from "effect";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { decodeProviderAccountsUser } from "#server/decodeSessionUser.ts";

const unknownAccounts = Effect.andThen(
	Effect.logError(
		"The session provider returned a user without providerAccounts, so what asks for them fails with AuthUnavailable. A provider that serves SessionUserWithProviderAccounts returns providerAccounts on its user, an Effect of a list of accountId and providerId.",
	),
	Effect.fail(new AuthUnavailable({ message: "Authentication is temporarily unavailable" })),
);

export const providerAccountsUser = Effect.fnUntraced(function* (value: unknown) {
	const { providerAccounts = unknownAccounts, ...user } = yield* decodeProviderAccountsUser(value);
	const accounts = yield* Effect.cached(
		Effect.map(providerAccounts, (values) => values.map(({ accountId, providerId }) => ({ accountId, providerId }))),
	);
	return { ...user, providerAccounts: accounts };
});
