import { Schema } from "effect";

// The scheme under which a phone's browser hands a provider's answer back to the app: the address of the app's page, backwards, so the server
// knows it from the declared origins and no request can name another one.
export function returnScheme(pageOrigin: string): string {
	return new URL(pageOrigin).hostname.split(".").toReversed().join(".");
}

// The app keeps the proof until the provider's answer is back. Better Auth keeps it in a cookie, which the phone's browser would have and the
// app not, and whoever else catches the answer has no use for it without the proof.
export const PhoneSignIn = Schema.Struct({ proof: Schema.String, scheme: Schema.String, url: Schema.String });
export type PhoneSignIn = typeof PhoneSignIn.Type;

export const SignedInOnPhone = Schema.Struct({ url: Schema.String });

export const SIGN_IN_PROOF_HEADER = "x-sign-in-proof";
