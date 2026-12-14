import { Cause, Effect } from "effect";
import { nameForStory } from "#test/nameForStory.ts";
import { CREDENTIAL, openHost } from "#test/native-page/openHost.ts";
import { type PageAnswer, visit } from "#test/native-page/visit.ts";
import { sessionApps } from "#test/session-app/story.tsx";

const BUNDLE = "https://localhost";

export const bundledApp = sessionApps.trait(
	"screen",
	"the app's page comes from an app bundle, names its host and stores alice's credential, and the host requires a session for error reports",
	function* ({ state }) {
		const host = yield* openHost([BUNDLE], true);
		const answers: Promise<PageAnswer>[] = [];
		state.hostReports = Effect.promise(() => Promise.all(answers)).pipe(
			Effect.map((answered) => ({
				answered,
				logged: host.recorder.logs
					.filter(({ annotations }) => annotations["browser.kind"] !== undefined)
					.map(({ annotations, cause }) => ({
						message: Cause.prettyErrors(cause)
							.map(({ message }) => message)
							.join(),
						user: annotations["user.id"],
					})),
			})),
		);
		yield* visit(answers, `${BUNDLE}/`);
		yield* nameForStory({ bearerToken: Effect.succeed(CREDENTIAL), origin: host.url });
	},
);
