import { Effect, Schema } from "effect";
import { fakeOauthProvider } from "@shivaedev/test-kits/identity/oauth.ts";
import type { httpVisitor, VisitorRequest } from "@shivaedev/test-story/server/httpVisitor.ts";
import { routeOutbound } from "@shivaedev/test-story/server/routeOutbound.ts";

type Browser = Pick<Effect.Success<ReturnType<typeof httpVisitor>>, "request">;

const Leaves = Schema.Struct({ url: Schema.String });
const LEAVES = ["/sign-in/social", "/link-social"];

export const googleAccounts = Effect.gen(function* () {
	const google = { chosen: "nobody", page: "" };
	const { credentials, server } = yield* fakeOauthProvider({
		profile: () => ({ email: `${google.chosen}@gmail.test`, name: google.chosen, sub: google.chosen }),
	});
	yield* routeOutbound({ "accounts.google.com": server.url, "oauth2.googleapis.com": server.url });
	return {
		// The page would leave for Google here, which the document of a story cannot, so this remembers where it wanted to go.
		browses: ({ request }: Browser) =>
			Effect.fnUntraced(function* (path: string, init?: VisitorRequest) {
				const response = yield* request(path, init);
				if (!(response.ok && LEAVES.some((end) => path.endsWith(end)))) {
					return response;
				}
				const { url } = yield* Effect.promise(() => response.json()).pipe(Effect.flatMap(Schema.decodeUnknownEffect(Leaves)), Effect.orDie);
				google.page = url;
				return Response.json({ redirect: false, url });
			}),
		// Where Google sends the browser once somebody has chosen their account there.
		chooses: Effect.fnUntraced(function* (person: string) {
			google.chosen = person;
			const consent = yield* Effect.promise(() => fetch(google.page, { redirect: "manual" }));
			const { pathname, search } = new URL(consent.headers.get("location") ?? "", "http://nowhere.test");
			return `${pathname}${search}`;
		}),
		env: { "GOOGLE_SIGN_IN_CLIENT_ID": credentials.clientId, "GOOGLE_SIGN_IN_CLIENT_SECRET": credentials.clientSecret },
	};
});
