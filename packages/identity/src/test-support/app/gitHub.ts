import { type Duration, Effect } from "effect";
import { fakeOauthProvider } from "@shivaedev/test-kits/identity/oauth.ts";
import { routeOutbound } from "@shivaedev/test-story/server/routeOutbound.ts";
import { emailOf, gitHubId } from "#test/app/people.ts";
import { PERSON_HEADER, throughProvider } from "#test/app/throughProvider.ts";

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

export function signInThroughGitHub(baseUrl: string, name: string, waits: Duration.Input = 0) {
	return throughProvider(baseUrl, { path: "sign-in/social", person: name, provider: "github", waits });
}
