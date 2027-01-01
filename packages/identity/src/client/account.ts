import { Effect, Redacted, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { accountCommand } from "#client/accountCommand.ts";
import { type AuthActionResult, authCall } from "#client/adapters/authCall.ts";
import { continuedSignIn } from "#client/adapters/continuedSignIn.ts";
import { replacesSession } from "#client/adapters/sessionReplacement.ts";
import { startGuest } from "#client/startGuest.ts";
import { waitingConfirmation } from "#client/waitingConfirmation.ts";
import { SIGN_IN_OFFERS_PATH, SignInOffers } from "#signInOffers.ts";

type Route<TInput, A = unknown> = (input: TInput, options: { readonly signal: AbortSignal }) => Promise<AuthActionResult<A, object>>;

interface ProviderSignIn {
	readonly "callbackURL": string;
	readonly "errorCallbackURL": string;
	readonly provider: string;
}

export interface AccountRoutes {
	readonly $fetch: (
		path: string,
		options: { readonly body?: object; readonly method: "GET" | "POST"; readonly signal: AbortSignal },
	) => Promise<AuthActionResult<unknown, object>>;
	readonly changeEmail: Route<{ readonly "callbackURL"?: string; readonly newEmail: string; readonly password: string }>;
	readonly changePassword: Route<{ currentPassword: string; newPassword: string }>;
	readonly linkSocial: Route<ProviderSignIn & { readonly password?: string }>;
	readonly requestPasswordReset: Route<{ email: string; "redirectTo"?: string }>;
	readonly resetPassword: Route<{ newPassword: string; token: string }>;
	readonly sendVerificationEmail: Route<{ "callbackURL"?: string; email: string }>;
	readonly signIn: {
		readonly email: Route<{ confirmationToken?: string; email: string; "oauth_query"?: string; password: string }>;
		readonly social: Route<ProviderSignIn & { readonly "oauth_query"?: string }>;
	};
	readonly signOut: Route<Record<never, never>>;
	readonly signUp: {
		readonly email: Route<
			{ "callbackURL"?: string; email: string; name: string; "oauth_query"?: string; password: string },
			{ readonly token?: string | null | undefined } | null
		>;
	};
	readonly updateUser: Route<{ name: string }>;
	readonly verifyEmail: Route<{ query: { token: string } }>;
}

const Password = Schema.Redacted(Schema.String);
const TypedPassword = Schema.Redacted(Schema.String.check(Schema.isNonEmpty({ message: "Enter a password." })));
const EmailAddress = Schema.String.check(Schema.isPattern(/\S@\S/u, { message: "Enter an email address." })).annotate({ format: "email" });
const PersonName = Schema.String.check(Schema.isNonEmpty({ message: "Enter your name." }));
const providerSignIn = { "callbackURL": Schema.String, "errorCallbackURL": Schema.String, provider: Schema.String };
const nextPage = { "callbackURL": Schema.optionalKey(Schema.String) };

export function accountClient(client: AccountRoutes) {
	const signUp = accountCommand(
		"signUp",
		{ ...nextPage, email: EmailAddress, name: PersonName, password: TypedPassword },
		authCall(({ password, ...input }, signal) => client.signUp.email(continuedSignIn({ ...input, password: Redacted.value(password) }), { signal })),
		{ email: "email", newPassword: "password" },
	);
	const readOffers = authCall((_: Record<never, never>, signal) => client.$fetch(SIGN_IN_OFFERS_PATH, { method: "GET", signal }));
	return {
		// The answer of the server is the address of the provider, and Better Auth's client opens it.
		addSignIn: accountCommand(
			"addSignIn",
			{ ...providerSignIn, password: Schema.optionalKey(Password) },
			authCall(({ password, ...input }, signal) =>
				client.linkSocial({ ...input, ...(password === undefined ? {} : { password: Redacted.value(password) }) }, { signal }),
			),
			{ password: "password" },
		),
		changeEmail: accountCommand(
			"changeEmail",
			{ ...nextPage, newEmail: Schema.String, password: Password },
			authCall(({ password, ...input }, signal) => client.changeEmail({ ...input, password: Redacted.value(password) }, { signal })),
			{ email: "newEmail", password: "password" },
		),
		changeName: accountCommand(
			"changeName",
			{ name: Schema.String },
			authCall((input, signal) => client.updateUser(input, { signal })),
		),
		changePassword: accountCommand(
			"changePassword",
			{ currentPassword: Password, newPassword: Password },
			replacesSession(
				authCall(({ currentPassword, newPassword }, signal) =>
					client.changePassword({ currentPassword: Redacted.value(currentPassword), newPassword: Redacted.value(newPassword) }, { signal }),
				),
			),
			{ newPassword: "newPassword", password: "currentPassword" },
		),
		confirmEmail: accountCommand(
			"confirmEmail",
			{ token: Schema.String },
			authCall((query, signal) => client.verifyEmail({ query }, { signal })),
		),
		requestPasswordReset: accountCommand(
			"requestPasswordReset",
			{ email: EmailAddress, "redirectTo": Schema.optionalKey(Schema.String) },
			authCall((input, signal) => client.requestPasswordReset(input, { signal })),
			{
				email: "email",
			},
		),
		resetPassword: accountCommand(
			"resetPassword",
			{ newPassword: TypedPassword, token: Schema.String },
			authCall(({ newPassword, token }, signal) => client.resetPassword({ newPassword: Redacted.value(newPassword), token }, { signal })),
			{ newPassword: "newPassword" },
		),
		sendConfirmation: accountCommand(
			"sendConfirmation",
			{ ...nextPage, email: Schema.String },
			authCall((input, signal) => client.sendVerificationEmail(input, { signal })),
			{
				email: "email",
			},
		),
		signIn: accountCommand(
			"signIn",
			{ email: EmailAddress, password: TypedPassword },
			authCall(({ password, ...input }, signal) =>
				client.signIn.email(continuedSignIn({ ...input, ...waitingConfirmation(), password: Redacted.value(password) }), { signal }),
			),
			{ email: "email", password: "password" },
		),
		signInOffers: Atom.make(Effect.flatMap(readOffers({}), Schema.decodeUnknownEffect(SignInOffers))),
		signInWith: accountCommand(
			"signInWith",
			providerSignIn,
			authCall((input, signal) => client.signIn.social(continuedSignIn(input), { signal })),
		),
		signOut: accountCommand(
			"signOut",
			{},
			authCall((_, signal) => client.signOut({}, { signal })),
		),
		// A page of the app gets no token to read, only `null` when the person must confirm their address first.
		signUp: {
			...signUp,
			run: (input: Parameters<typeof signUp.run>[0]) => Effect.map(signUp.run(input), (created) => ({ signedIn: created?.token !== null })),
		},
		startGuest: startGuest(client),
	};
}

export type AccountClient = ReturnType<typeof accountClient>;
