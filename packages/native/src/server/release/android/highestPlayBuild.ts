import { Effect, Option, type Redacted, Schema } from "effect";
import { HttpClientRequest } from "effect/http";
import { askPlay, playToken } from "#server/release/android/askPlay.ts";
import type { PlayAccount } from "#server/release/android/playAccount.ts";
import { deleteEdit, openEdit } from "#server/release/android/playEdit.ts";
import { waitingInPlay } from "#server/release/android/waitingInPlay.ts";
import { storeProblem } from "#server/release/askStore.ts";
import { refuse } from "#server/release/Refused.ts";
import type { ReleaseRequest } from "#server/release/Request.ts";

const Files = Schema.Array(Schema.Struct({ versionCode: Schema.Int }));
const Bundles = Schema.Struct({ bundles: Schema.optionalKey(Files) });
const Apks = Schema.Struct({ apks: Schema.optionalKey(Files) });

const BAD_REQUEST = 400;
const SIGN_IN_ADVICE =
	"Check this computer's date and time, and in the Google Cloud console that the JSON key still exists. Google refused the sign-in";
const NOT_FOUND = 404;
const REFUSED = new Set([401, 403]);

const uploadedBuilds = Effect.fn("Native.uploadedBuilds")(function* (url: string, token: Redacted.Redacted) {
	const { bundles = [] } = yield* askPlay(token, HttpClientRequest.get(`${url}/bundles`), Bundles);
	const { apks = [] } = yield* askPlay(token, HttpClientRequest.get(`${url}/apks`), Apks);
	return [...bundles, ...apks].map(({ versionCode }) => versionCode);
});

// The highest build number Google Play has of the app, or none before the first upload. That one has to go through Play Console.
export const highestPlayBuild = Effect.fn("Native.highestPlayBuild")(
	function* ({ app }: ReleaseRequest, account: PlayAccount) {
		const token = yield* playToken(account).pipe(
			Effect.catchIf(
				(error) => error._tag === "ApiClientError" && error.status === BAD_REQUEST,
				() => refuse(`${SIGN_IN_ADVICE} of ${account.email}`),
			),
		);
		const { builds, waiting } = yield* Effect.acquireUseRelease(
			openEdit(app.id, token),
			(edit) => Effect.all({ builds: uploadedBuilds(edit.url, token), waiting: waitingInPlay(app.id, edit, token) }),
			(edit) => deleteEdit(edit, token),
		);
		if (waiting.length > 0) {
			return yield* refuse(...waiting);
		}
		return builds.length === 0 ? Option.none<number>() : Option.some(Math.max(...builds));
	},
	(asked, { app }, { email }) =>
		asked.pipe(
			Effect.catchTags({
				ApiClientError: (error) => {
					if (error.status === NOT_FOUND) {
						return Effect.succeed(Option.none<number>());
					}
					const advice = REFUSED.has(error.status ?? 0)
						? `Enable the Google Play Android Developer API in the Google Cloud project of ${email}, and invite that address in Play Console > Users and permissions with "View app information" and "Release apps to testing tracks" for ${app.id}`
						: "Try again";
					return refuse(`${advice}. ${storeProblem(error)}`);
				},
				UnreadableKey: () => refuse("Download the service account's key again as JSON; the private key in it cannot be read"),
			}),
		),
);
