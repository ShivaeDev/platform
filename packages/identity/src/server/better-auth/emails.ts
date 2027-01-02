import type { Duration, Effect, Redacted } from "effect";
import type { BetterAuthHookError } from "#server/better-auth/databaseHooks.ts";

interface Message {
	readonly url: Redacted.Redacted<string>;
	readonly user: {
		id: string;
		email: string;
		name: string;
	};
}

export type LinkEmail = Message &
	(
		| { readonly _tag: "ConfirmAccount"; readonly token: Redacted.Redacted<string> }
		| { readonly _tag: "ApproveEmailChange"; readonly token: Redacted.Redacted<string>; readonly newEmail: string }
		| { readonly _tag: "ConfirmNewAddress"; readonly token: Redacted.Redacted<string>; readonly newEmail: string }
		| { readonly _tag: "ResetPassword"; readonly token: Redacted.Redacted<string> }
		| { readonly _tag: "AccountAlreadyExists" }
	);

// A code has no link, because the page that it opens is the one where somebody asked for it.
export interface CodeEmail {
	readonly _tag: "SignInCode";
	readonly code: Redacted.Redacted<string>;
	readonly user: { readonly email: string };
}

// Goes out with the last code of an address, so that nobody who uses up its codes keeps its owner out. The link signs nobody in, so a program that opens every link of a mail does no harm.
export interface MoreCodesEmail {
	readonly _tag: "MoreCodes";
	readonly url: Redacted.Redacted<string>;
	readonly user: { readonly email: string };
}

export type AuthEmail = CodeEmail | LinkEmail | MoreCodesEmail;

export interface BetterAuthEmails<R = never> {
	readonly deliver: (message: AuthEmail) => Effect.Effect<void, BetterAuthHookError, R>;
	readonly routes: Readonly<Record<LinkEmail["_tag"], string>>;
	readonly window?: Duration.Input;
	readonly windows?: Readonly<Partial<Record<LinkEmail["_tag"], Duration.Input>>>;
}
