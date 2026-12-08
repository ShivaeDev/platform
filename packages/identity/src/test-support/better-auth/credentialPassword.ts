import type { AuthContext } from "better-auth";
import { Effect } from "effect";
import { PASSWORD_HASH } from "#test/passwords.ts";

// The mount checks the current password before an email change, so a story's account needs a credential to change its address.
export const credentialPassword = Effect.fnUntraced(function* (
	auth: { readonly $context: Promise<Pick<AuthContext, "internalAdapter">> },
	userId: string,
) {
	const { internalAdapter } = yield* Effect.promise(() => auth.$context);
	yield* Effect.promise(() => internalAdapter.createAccount({ accountId: userId, password: PASSWORD_HASH, providerId: "credential", userId }));
});
