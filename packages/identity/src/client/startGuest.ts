import { Effect, Predicate } from "effect";
import type { AuthFailure } from "#client/AuthFailure.ts";
import { accountCommand } from "#client/accountCommand.ts";
import { type AuthActionResult, authCall } from "#client/adapters/authCall.ts";

interface GuestRoutes {
	readonly signIn: {
		readonly anonymous: (
			input: Record<never, never>,
			options: { readonly signal: AbortSignal },
		) => Promise<AuthActionResult<unknown, { readonly code?: string | undefined }>>;
	};
}

function isAlreadyGuest({ cause }: AuthFailure) {
	return Predicate.hasProperty(cause, "code") && cause.code === "ANONYMOUS_USERS_CANNOT_SIGN_IN_AGAIN_ANONYMOUSLY";
}

// Whoever is a guest already stays the one they are.
export function startGuest(client: GuestRoutes) {
	const start = authCall((input: Record<never, never>, signal) => client.signIn.anonymous(input, { signal }));
	return accountCommand("startGuest", {}, (input) =>
		start(input).pipe(
			Effect.asVoid,
			Effect.catchIf(isAlreadyGuest, () => Effect.void),
		),
	);
}
