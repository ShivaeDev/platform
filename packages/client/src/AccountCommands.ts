import type { Effect, Redacted } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import type { SignInOffers } from "@shivaedev/identity/signInOffers.ts";
import type { NamedOperation } from "#boundOperation.ts";

type AccountCommand<TInput> = Omit<NamedOperation<TInput, unknown, unknown, never, never>, "run"> & {
	readonly run: (input: TInput) => Effect.Effect<unknown, unknown, AtomRegistry>;
};

interface ProviderPages {
	readonly "callbackURL": string;
	readonly "errorCallbackURL": string;
	readonly provider: string;
}

// The account section shows a row for each of these that the application gives. Identity's accountClient has them all.
export interface AccountCommands {
	readonly addSignIn?: AccountCommand<ProviderPages & { readonly password?: Redacted.Redacted }>;
	readonly changeEmail?: AccountCommand<{ readonly "callbackURL"?: string; readonly newEmail: string; readonly password: Redacted.Redacted }>;
	readonly changeName?: AccountCommand<{ readonly name: string }>;
	readonly changePassword?: AccountCommand<{ readonly currentPassword: Redacted.Redacted; readonly newPassword: Redacted.Redacted }>;
	readonly confirmEmail?: AccountCommand<{ readonly token: string }>;
	readonly requestPasswordReset?: AccountCommand<{ readonly email: string; readonly "redirectTo"?: string }>;
	readonly sendConfirmation?: AccountCommand<{ readonly "callbackURL"?: string; readonly email: string }>;
	readonly signInOffers?: Atom.Atom<AsyncResult.AsyncResult<SignInOffers, unknown>>;
	readonly signInWith?: AccountCommand<ProviderPages>;
}
