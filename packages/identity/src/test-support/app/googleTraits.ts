import { fakeOauthProvider } from "@shivaedev/test-kits/identity/oauth.ts";
import { routeOutbound } from "@shivaedev/test-story/server/routeOutbound.ts";
import { emailOf } from "#test/app/people.ts";
import { app, configured } from "#test/app/story.ts";
import { PERSON_HEADER } from "#test/app/throughProvider.ts";

export const googleWithoutKeys = configured("the app declares Google, and nobody gave its host the keys", (settings) => {
	settings.providers = ["google"];
	Object.assign(settings.env, { "GOOGLE_CLIENT_ID": "", "GOOGLE_CLIENT_SECRET": "" });
});

export const googleAnswers = app.trait(
	"configured",
	"the app offers Google, which knows everyone by an address that it confirmed",
	function* ({ settings }) {
		const { credentials, server } = yield* fakeOauthProvider({
			profile: ({ headers }) => {
				const name = String(headers[PERSON_HEADER]);
				return { email: emailOf(name), name, sub: `google-${name}` };
			},
		});
		yield* routeOutbound({ "accounts.google.com": server.url, "oauth2.googleapis.com": server.url });
		settings.providers = ["google"];
		Object.assign(settings.env, { "GOOGLE_CLIENT_ID": credentials.clientId, "GOOGLE_CLIENT_SECRET": credentials.clientSecret });
	},
);
