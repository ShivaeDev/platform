import type { Redacted } from "effect";
import type { NamedOperation } from "#client/boundOperation.ts";

type AccountCommand<TInput> = NamedOperation<TInput, unknown, unknown, never, never>;

// The account section shows a row for each of these that the application gives. Identity's accountClient has them all.
export interface AccountCommands {
	readonly changeEmail?: AccountCommand<{ readonly "callbackURL"?: string; readonly newEmail: string; readonly password: Redacted.Redacted }>;
	readonly changeName?: AccountCommand<{ readonly name: string }>;
	readonly changePassword?: AccountCommand<{ readonly currentPassword: Redacted.Redacted; readonly newPassword: Redacted.Redacted }>;
	readonly sendConfirmation?: AccountCommand<{ readonly "callbackURL"?: string; readonly email: string }>;
}
