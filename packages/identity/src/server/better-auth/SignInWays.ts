import type { SignInProvider } from "#server/better-auth/providerKeys.ts";

export interface SignInWays {
	// People type their address and sign in with six digits from a mail. Nobody has a password then.
	readonly codes?: true | undefined;
	readonly nativeOrigins?: readonly string[] | undefined;
	readonly providers?: readonly SignInProvider[] | undefined;
	// `false` where nobody makes an account by themselves, whichever way they come. Left out, everybody may.
	readonly signUp?: false | undefined;
}
