import { Effect, Predicate } from "effect";
import type { AuthFailure } from "#client/AuthFailure.ts";
import type { AccountRoutes } from "#client/account.ts";
import { accountCommand } from "#client/accountCommand.ts";
import { authCall } from "#client/adapters/authCall.ts";

function isAlreadyGuest({ cause }: AuthFailure) {
	return Predicate.hasProperty(cause, "code") && cause.code === "ANONYMOUS_USERS_CANNOT_SIGN_IN_AGAIN_ANONYMOUSLY";
}

// For an app that lets guests in. Whoever is a guest already stays the one they are.
export function startGuest(client: Pick<AccountRoutes, "$fetch">) {
	const starts = authCall((_: Record<never, never>, signal) => client.$fetch("/sign-in/anonymous", { body: {}, method: "POST", signal }));
	return accountCommand("startGuest", {}, (input) =>
		starts(input).pipe(
			Effect.asVoid,
			Effect.catchIf(isAlreadyGuest, () => Effect.void),
		),
	);
}
