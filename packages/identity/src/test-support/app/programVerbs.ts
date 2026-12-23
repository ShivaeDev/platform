import { createAuthClient } from "better-auth/client";
import { Effect, Redacted, Schema } from "effect";
import { vi } from "vitest";
import { accountClient } from "#client/account.ts";
import type { Host } from "#test/app/host.ts";
import { emailOf } from "#test/app/people.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

const CALLBACK = "http://localhost:8123/callback";
const Registered = Schema.Struct({ clientId: Schema.String }).pipe(Schema.encodeKeys({ clientId: "client_id" }));
const Continued = Schema.Struct({ url: Schema.String });
const continuesTo = Schema.decodeUnknownOption(Continued);

export function programVerbs({ baseUrl }: Host, tell: (line: string) => void) {
	const headers = { origin: baseUrl };
	function answered<A>(schema: Schema.Decoder<A>, path: string, init?: RequestInit) {
		return Effect.promise(async () => (await fetch(`${baseUrl}/api/auth/oauth2/${path}`, init)).json()).pipe(
			Effect.flatMap(Schema.decodeUnknownEffect(schema)),
		);
	}
	return {
		// The browser stands on the page the server sends it to, with the program's signed request in its address.
		programAsks: Effect.fnUntraced(function* () {
			tell("a program asks for access, and the browser opens the sign-in page");
			const { clientId } = yield* answered(Registered, "register", {
				body: JSON.stringify({ "application_type": "native", "redirect_uris": [CALLBACK], "token_endpoint_auth_method": "none" }),
				headers: { ...headers, "content-type": "application/json" },
				method: "POST",
			});
			const request = new URLSearchParams({
				"client_id": clientId,
				"code_challenge": "a".repeat(43),
				"code_challenge_method": "S256",
				"redirect_uri": CALLBACK,
				"response_type": "code",
				scope: "mcp",
				state: "story",
			});
			const page = new URL((yield* answered(Continued, `authorize?${request}`)).url, baseUrl);
			vi.stubGlobal("location", page);
			yield* Effect.addFinalizer(() => Effect.sync(() => vi.unstubAllGlobals()));
			return page.pathname;
		}),
		signsInOnThatPage: (name: string) => {
			tell(`${name} signs in on that page with the right password`);
			const account = accountClient(createAuthClient({ "baseURL": baseUrl, fetchOptions: { headers } }));
			return account.signIn.run({ email: emailOf(name), password: Redacted.make(CURRENT_PASSWORD) }).pipe(
				Effect.match({
					onFailure: ({ code, message }) => `${code}: ${message}`,
					onSuccess: (answer) => {
						const next = continuesTo(answer);
						return next._tag === "Some" ? `signed in, on to ${new URL(next.value.url, baseUrl).pathname}` : "signed in";
					},
				}),
			);
		},
	};
}
