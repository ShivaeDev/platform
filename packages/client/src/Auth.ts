import type { Effect } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import type { AccountClient } from "@shivaedev/identity/client/account.ts";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import type { AuthSession } from "#authSession.ts";

// Its answer comes once the app knows the new session, so a form stays busy until the person's own page replaces it.
type Entering<TCommand extends AccountClient["signIn"] | AccountClient["signInWithCode"] | AccountClient["signUp"] | AccountClient["startGuest"]> =
	Omit<TCommand, "run"> & {
		readonly run: (
			...input: Parameters<TCommand["run"]>
		) => Effect.Effect<Effect.Success<ReturnType<TCommand["run"]>>, Effect.Error<ReturnType<TCommand["run"]>>, AtomRegistry>;
	};

export interface AuthActions extends Omit<AccountClient, "signIn" | "signInWithCode" | "signOut" | "signUp" | "startGuest"> {
	readonly signIn: Entering<AccountClient["signIn"]>;
	readonly signInWithCode: Entering<AccountClient["signInWithCode"]>;
	readonly signOut: Atom.AtomResultFn<void, unknown, Effect.Error<ReturnType<AccountClient["signOut"]["run"]>>>;
	readonly signUp: Entering<AccountClient["signUp"]>;
	readonly startGuest: Entering<AccountClient["startGuest"]>;
}

// What `makeAuth()` makes, for an app that never loads Better Auth.
export interface Auth {
	readonly actions: AuthActions;
	readonly session: AuthSession<RememberedSession | null, unknown>;
}
