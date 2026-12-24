import { Clock } from "effect";

// A program's signed request stands in the address of the sign-in page, and the server goes on with it after the sign-in.
// It refuses the right password when that request has expired, so an expired one stays behind and the person is simply signed in.
export function continuedSignIn<TInput extends object>(input: TInput): TInput & { readonly "oauth_query"?: string } {
	const search = "location" in globalThis ? globalThis.location.search.slice(1) : "";
	// A provider that refused somebody adds why behind the request, which its signature does not cover.
	const query = search.replace(/&error=.*$/u, "");
	const { exp, sig } = Object.fromEntries(new URLSearchParams(query));
	const waiting = sig !== undefined && Number(exp) * 1000 > Clock.Clock.defaultValue().currentTimeMillisUnsafe();
	return waiting ? { ...input, "oauth_query": query } : input;
}
