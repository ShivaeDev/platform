import { type Duration, Effect, Schema } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { fakeOauthProvider } from "@shivaedev/test-kits/identity/oauth.ts";
import { routeOutbound } from "@shivaedev/test-story/server/routeOutbound.ts";
import { emailOf, gitHubId } from "#test/app/people.ts";

const Started = Schema.Struct({ url: Schema.String });
const PERSON_HEADER = "x-story-person";

export const gitHub = Effect.gen(function* () {
	const provider = yield* fakeOauthProvider({
		profile: ({ headers }) => {
			const name = String(headers[PERSON_HEADER]);
			return { email: emailOf(name), name, sub: gitHubId(name) };
		},
	});
	yield* routeOutbound({ "api.github.com": provider.server.url, "github.com": provider.server.url });
	return provider;
});

export type GitHub = Effect.Success<typeof gitHub>;

function cookiesOf(response: Response) {
	return response.headers
		.getSetCookie()
		.map((value) => value.split(";")[0] ?? "")
		.filter((pair) => !pair.endsWith("="))
		.join("; ");
}

// The browser's way to GitHub and back, with the redirects followed by hand so a story sees where the app sends it.
export const signInThroughGitHub = Effect.fnUntraced(function* (baseUrl: string, name: string, waits: Duration.Input = 0) {
	const start = yield* Effect.promise((signal) =>
		fetch(`${baseUrl}/api/auth/sign-in/social`, {
			body: JSON.stringify({ "callbackURL": `${baseUrl}/signed-in`, "errorCallbackURL": `${baseUrl}/refused`, provider: "github" }),
			headers: { "content-type": "application/json", origin: baseUrl },
			method: "POST",
			signal,
		}),
	);
	const { url } = yield* Effect.promise(() => start.json()).pipe(Effect.flatMap(Schema.decodeUnknownEffect(Started)), Effect.orDie);
	const consent = yield* Effect.promise(() => fetch(url, { headers: { [PERSON_HEADER]: name }, redirect: "manual" }));
	yield* TestClock.adjust(waits);
	const callback = yield* Effect.promise((signal) =>
		fetch(consent.headers.get("location") ?? "", { headers: { cookie: cookiesOf(start) }, redirect: "manual", signal }),
	);
	const page = new URL(callback.headers.get("location") ?? "", baseUrl);
	const cookie = cookiesOf(callback);
	return page.pathname === "/signed-in" && cookie !== "" ? { cookie } : { refusal: page.searchParams.get("error") ?? `sent to ${page.pathname}` };
});
