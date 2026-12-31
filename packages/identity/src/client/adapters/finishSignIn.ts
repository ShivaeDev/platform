import { type Context, Effect, Schema } from "effect";
import type { SessionCredential } from "#client/SessionCredential.ts";
import { type PhoneSignIn, SIGN_IN_PROOF_HEADER, SignedInOnPhone } from "#signInOnPhone.ts";

export type StoredLogin = Pick<Context.Service.Shape<typeof SessionCredential>, "read" | "write">;

interface ProviderAnswer extends Pick<PhoneSignIn, "proof" | "scheme"> {
	readonly fetch?: typeof globalThis.fetch;
	readonly link: string;
	readonly login: StoredLogin;
	readonly origin: string;
}

// Brings the provider's answer, which came to the app as a link, to the server, stores the login and says which page comes next. Any
// website can open such a link, so it never decides which address is asked.
export const finishSignIn = Effect.fn("Identity.finishSignIn")(function* ({
	fetch = globalThis.fetch,
	link,
	login,
	origin,
	proof,
	scheme,
}: ProviderAnswer) {
	const [address = "", answer = ""] = link.split("?", 2);
	const [, provider] = address.split("://callback/", 2);
	if (provider === undefined || !address.startsWith(`${scheme}:`) || !/^[\w-]+$/u.test(provider)) {
		return undefined;
	}
	const credential = yield* login.read;
	const reply = yield* Effect.tryPromise((signal) =>
		fetch(`${origin}/api/auth/callback/${provider}?${answer}`, {
			credentials: "omit",
			headers: { [SIGN_IN_PROOF_HEADER]: proof, ...(credential === null ? {} : { authorization: `Bearer ${credential}` }) },
			signal,
		}),
	);
	const { url } = yield* Schema.decodeUnknownEffect(SignedInOnPhone)(yield* Effect.tryPromise(() => reply.json()));
	const issued = reply.headers.get("set-auth-token");
	if (issued !== null) {
		yield* login.write(issued);
	}
	return url;
});
