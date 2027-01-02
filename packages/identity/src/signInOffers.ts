import { Schema } from "effect";

// What a person can sign in with here. The app sends the link for another address where it `changesEmail`, and the one that sets a password
// where it `resetsPassword`.
export const SignInOffers = Schema.Struct({
	changesEmail: Schema.Boolean,
	// Whether a new address gets an account with its first code, or null where nobody signs in with one.
	codes: Schema.NullOr(Schema.Struct({ signUp: Schema.Boolean })),
	password: Schema.Boolean,
	providers: Schema.Array(Schema.Struct({ id: Schema.String, name: Schema.String })),
	resetsPassword: Schema.Boolean,
});
export type SignInOffers = typeof SignInOffers.Type;

export const SIGN_IN_OFFERS_PATH = "/offered-sign-ins";
export const LAST_SIGN_IN_COOKIE = "better-auth.last_used_login_method";
