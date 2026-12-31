import { fakeOauthProvider } from "@shivaedev/test-kits/identity/oauth.ts";
import { routeOutbound } from "@shivaedev/test-story/server/routeOutbound.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { emailOf } from "#test/app/people.ts";
import { changeSettings } from "#test/app/settings.ts";
import { app, configured } from "#test/app/story.ts";
import { PERSON_HEADER } from "#test/app/throughProvider.ts";

export const googleWithoutKeys = configured("the app declares Google, and nobody gave its host the keys", {
	env: { "GOOGLE_SIGN_IN_CLIENT_ID": "", "GOOGLE_SIGN_IN_CLIENT_SECRET": "" },
	providers: ["google"],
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
		const env = { "GOOGLE_SIGN_IN_CLIENT_ID": credentials.clientId, "GOOGLE_SIGN_IN_CLIENT_SECRET": credentials.clientSecret };
		changeSettings(settings, { env, providers: ["google"] });
	},
);

export const googleKeyReplaced = configured("somebody replaced the app's secret at Google, and the app still has the old one", {
	env: { "GOOGLE_SIGN_IN_CLIENT_SECRET": "the-old-secret" },
});

export function signedInYesterday(name: string) {
	return app.trait("accounts", `${name}'s sign-in is a day old`, function* ({ accounts }) {
		const { ageSessions } = yield* authTestDatabase;
		yield* ageSessions(accounts.get(name)?.user.id ?? name);
	});
}
