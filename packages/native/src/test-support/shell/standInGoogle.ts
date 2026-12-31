import { Effect } from "effect";
import { fakeOauthProvider } from "@shivaedev/test-kits/identity/oauth.ts";
import { routeOutbound } from "@shivaedev/test-story/server/routeOutbound.ts";

const PERSON_HEADER = "x-story-person";

// The address at Google that its owner never confirmed.
const UNCONFIRMED = "alice";

interface Person {
	readonly email: string;
	readonly name: string;
}

export const standInGoogle = Effect.fn("NativeStory.standInGoogle")(function* (person: (name: string) => Person) {
	const { credentials, server } = yield* fakeOauthProvider({
		profile: ({ headers }) => {
			const { email, name } = person(String(headers[PERSON_HEADER]));
			return { email, emailVerified: name !== UNCONFIRMED, name, sub: email };
		},
	});
	yield* routeOutbound({ "accounts.google.com": server.url, "oauth2.googleapis.com": server.url });
	return {
		env: { "GOOGLE_SIGN_IN_CLIENT_ID": credentials.clientId, "GOOGLE_SIGN_IN_CLIENT_SECRET": credentials.clientSecret },
		// The phone's browser at Google, up to the link that opens the app.
		leadsBack: Effect.fnUntraced(function* (page: string, name: string, host: string) {
			const agreed = yield* Effect.promise(() => fetch(page, { headers: { [PERSON_HEADER]: name }, redirect: "manual" }));
			const { pathname, search } = new URL(agreed.headers.get("location") ?? "", host);
			const answered = yield* Effect.promise(() => fetch(`${host}${pathname}${search}`, { redirect: "manual" }));
			return answered.headers.get("location") ?? `The host answered ${answered.status}`;
		}),
	};
});
