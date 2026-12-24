import { Schema } from "effect";

// What a person can sign in with here. `password` says that the app has passwords and sends the link that sets one.
export const SignInOffers = Schema.Struct({
	password: Schema.Boolean,
	providers: Schema.Array(Schema.Struct({ id: Schema.String, name: Schema.String })),
});
export type SignInOffers = typeof SignInOffers.Type;

export const SIGN_IN_OFFERS_PATH = "/offered-sign-ins";
export const LAST_SIGN_IN_COOKIE = "better-auth.last_used_login_method";
