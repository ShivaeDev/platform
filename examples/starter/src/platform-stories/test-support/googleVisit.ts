import { Effect, Layer, Schema } from "effect";
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { fakeOauthProvider } from "@shivaedev/test-kits/identity/oauth.ts";
import { seedCookies } from "@shivaedev/test-story/server/adapters/seedCookies.ts";
import type { VisitorRequest } from "@shivaedev/test-story/server/httpVisitor.ts";
import { routeOutbound } from "@shivaedev/test-story/server/routeOutbound.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { ALICE_PASSWORD } from "#test-support/alicePassword.ts";
import { openApp } from "#test-support/appScreen.tsx";
import { startHost } from "#test-support/host.ts";
import { postgres } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

const ToGoogle = Schema.Struct({ url: Schema.String });

export const googleVisit = storyKit({
	...postgres,
	*create() {
		const google = { chosen: "nobody", page: "" };
		const { credentials, server } = yield* fakeOauthProvider({
			profile: () => ({ email: `${google.chosen}@app.test`, name: google.chosen, sub: google.chosen }),
		});
		yield* routeOutbound({ "accounts.google.com": server.url, "oauth2.googleapis.com": server.url });
		const host = yield* startHost(Layer.empty, {
			"GOOGLE_SIGN_IN_CLIENT_ID": credentials.clientId,
			"GOOGLE_SIGN_IN_CLIENT_SECRET": credentials.clientSecret,
		});
		yield* mintUser(AppAuth, host, "alice", { password: ALICE_PASSWORD });
		const browser = yield* host.visitor();
		// The page would leave for Google here, and the story's document cannot, so the kit remembers where it wanted to go.
		const request = Effect.fnUntraced(function* (path: string, init?: VisitorRequest) {
			const response = yield* browser.request(path, init);
			if (!(path.endsWith("/sign-in/social") && response.ok)) {
				return response;
			}
			const answer = yield* Effect.promise(() => response.json()).pipe(Effect.flatMap(Schema.decodeUnknownEffect(ToGoogle)), Effect.orDie);
			google.page = answer.url;
			return Response.json({ redirect: false, url: answer.url });
		});
		return { google, host, visitor: { ...browser, request } };
	},
	inspect: ({ google }) => google,
	name: "sign in with Google",
	stages: [],
	verbs: ({ google, host, visitor }, story) => {
		const opensApp = Effect.fn("GoogleVisit.opensApp")(function* (route: string) {
			story.tell(`the browser opens ${route}`);
			const page = yield* openApp({ host, route, visitor });
			yield* seedCookies((yield* visitor.cookies()).filter(({ httpOnly }) => !httpOnly).map(({ name, value }) => ({ name, value })));
			const verbs = uiScreenVerbs(page, story.tell);
			yield* verbs.settle();
			return { ...verbs, closes: () => page.view.unmount };
		});
		return {
			comesBackFromGoogle: Effect.fn("GoogleVisit.comesBackFromGoogle")(function* (person: string) {
				story.tell(`${person} is chosen at Google`);
				google.chosen = person;
				const consent = yield* Effect.promise(() => fetch(google.page, { redirect: "manual" }));
				const { pathname, search } = new URL(consent.headers.get("location") ?? "", host.baseUrl);
				const answer = yield* visitor.request(`${pathname}${search}`);
				return yield* opensApp(answer.headers.get("location") ?? "nowhere");
			}),
			opensApp,
		};
	},
});
