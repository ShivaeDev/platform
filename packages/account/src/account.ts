import { Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { NeedsAuth, NeedsContract } from "@shivaedev/client/ui/needs.ts";
import { appAuth, contractOf } from "@shivaedev/client/ui/runningApp.ts";
import { PageRegistry } from "@shivaedev/client/ui/visitor.ts";
import { Account, type identityAccountWire } from "@shivaedev/identity/generated/Account.ts";

export type Profile = (typeof identityAccountWire)["profile"]["success"]["Type"];
export type SignInAccount = Profile["signIns"][number];
export type NeedsAccount = NeedsAuth | NeedsContract<"identity.account">;

export const account = contractOf(Account);

export const actions = Effect.map(appAuth, (auth) => auth.actions);

// The page learns what the server now says of the session: the name in the menu, or that the address is confirmed.
export const refreshSession = Effect.gen(function* () {
	const { session } = yield* appAuth;
	yield* Effect.ignore(Effect.provideService(session.refresh, AtomRegistry.AtomRegistry, yield* PageRegistry));
});
