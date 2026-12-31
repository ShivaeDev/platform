import type { BetterAuthPlugin } from "better-auth";
import { addOAuthServerContext, createAuthMiddleware } from "better-auth/api";
import { parseSetCookieHeader } from "better-auth/cookies";
import { Option, Schema } from "effect";
import { returnScheme, SIGN_IN_PROOF_HEADER } from "#signInOnPhone.ts";

const StartedOnPhone = Schema.fromJsonString(Schema.Struct({ "serverContext": Schema.Struct({ returnScheme: Schema.String }) }));
const startedOnPhone = Schema.decodeUnknownOption(StartedOnPhone);

// A provider's page opens in the phone's browser, which has neither the app's session nor the proof that the app asked. So the provider's
// answer goes on to the app unread, and the app brings it here again with both.
export function phoneSignIn(nativeOrigins: readonly string[]) {
	return {
		hooks: {
			before: [
				{
					handler: createAuthMiddleware(async ({ headers }) => {
						await addOAuthServerContext({ returnScheme: returnScheme(headers?.get("origin") ?? "") });
					}),
					matcher: ({ headers, path }) =>
						(path === "/sign-in/social" || path === "/link-social") && nativeOrigins.includes(headers?.get("origin") ?? ""),
				},
				{
					handler: createAuthMiddleware(async ({ context, params, query, redirect }) => {
						const stored = await context.internalAdapter.findVerificationValue(`auth-state:${query?.state}`);
						const started = startedOnPhone(stored?.value);
						if (Option.isSome(started)) {
							throw redirect(`${started.value.serverContext.returnScheme}://callback/${params?.id}?${new URLSearchParams(query)}`);
						}
					}),
					matcher: ({ headers, method, path }) => path === "/callback/:id" && method === "GET" && headers?.has(SIGN_IN_PROOF_HEADER) !== true,
				},
			],
		},
		id: "identity-phone-sign-in",
	} satisfies BetterAuthPlugin;
}

export function withProof(headers: Headers, stateCookie: string): Headers {
	const proof = headers.get(SIGN_IN_PROOF_HEADER);
	if (proof === null) {
		return headers;
	}
	const proven = new Headers(headers);
	proven.set("cookie", `${stateCookie}=${proof.replace(/;.*$/u, "")}`);
	return proven;
}

// The app's page can read neither a cookie nor where a redirect leads.
export function phoneAnswer(reply: Response, stateCookie: string, pageOrigin: string): Response {
	const url = reply.headers.get("location");
	if (url === null) {
		return reply;
	}
	const headers = new Headers(reply.headers);
	const proof = parseSetCookieHeader(headers.get("set-cookie") ?? "").get(stateCookie)?.value ?? "";
	headers.delete("content-length");
	headers.delete("location");
	return Response.json(proof === "" ? { url } : { proof, scheme: returnScheme(pageOrigin), url }, { headers });
}
