import { Effect, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { backoff } from "@shivaedev/errors/backoff.ts";
import type { AccountRoutes } from "#client/account.ts";
import { authCall } from "#client/adapters/authCall.ts";
import { SIGN_IN_OFFERS_PATH, SignInOffers } from "#signInOffers.ts";

// The sign-in page has no form before it hears this, and nothing on it to ask again.
export function signInOffers(client: AccountRoutes) {
	const read = authCall((_: Record<never, never>, signal) => client.$fetch(SIGN_IN_OFFERS_PATH, { method: "GET", signal }));
	return Atom.make(Effect.flatMap(Effect.retry(read({}), backoff("1 second", "5 seconds")), Schema.decodeUnknownEffect(SignInOffers)));
}
