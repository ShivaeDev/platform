import { Effect, type Redacted, Schema } from "effect";
import { HttpClientRequest } from "effect/http";
import { askPlay } from "#server/release/android/askPlay.ts";
import { INTERNAL_TRACK } from "#server/release/android/internalTrack.ts";
import { HOST, type PlayEdit } from "#server/release/android/playEdit.ts";

const Tracks = Schema.Struct({ tracks: Schema.optionalKey(Schema.Array(Schema.Struct({ track: Schema.String }))) });
const Releases = Schema.Struct({
	releases: Schema.optionalKey(
		Schema.Array(Schema.Struct({ releaseLifecycleState: Schema.optionalKey(Schema.String), releaseName: Schema.optionalKey(Schema.String) })),
	),
});

const NOT_FOUND = 404;
const IN_REVIEW = "RELEASE_LIFECYCLE_STATE_IN_REVIEW";

const ADVICE = new Map<string, (release: string) => string>([
	[
		"RELEASE_LIFECYCLE_STATE_APPROVED_NOT_PUBLISHED",
		(release) =>
			`Wait until ${release} is published on its planned day, or discard it. Google approved it, and does not say whether this release would publish it. Do not publish it only to get a test build out`,
	],
	[IN_REVIEW, (release) => `Wait until the review of ${release} ends; Google Play refuses this release while a review runs`],
	[
		"RELEASE_LIFECYCLE_STATE_NOT_SENT_FOR_REVIEW",
		(release) =>
			`Send ${release} for review or discard it in Play Console > Publishing overview; it is not sent yet, and this release could take it along`,
	],
]);

// On the internal track only testers could get what this release takes along, and it takes the place of what stands there. An app that is
// still a draft may hold its earlier internal releases in such a state.
function stops(track: string, state: string): boolean {
	return track !== INTERNAL_TRACK || state === IN_REVIEW;
}

// What to do about each release that waits for a person or for Google before this one can go out. A commit sends the changes of the app
// for review, and Google does not say whether that takes along what somebody saved in Play Console, such as a release for the public. So
// this is asked before the build and again before the commit, some minutes later.
export const waitingInPlay = Effect.fn("Native.waitingInPlay")(function* (app: string, { url }: PlayEdit, token: Redacted.Redacted) {
	const { tracks = [] } = yield* askPlay(token, HttpClientRequest.get(`${url}/tracks`), Tracks);
	const found = yield* Effect.forEach(tracks, ({ track }) =>
		askPlay(
			token,
			HttpClientRequest.get(`${HOST}/androidpublisher/v3/applications/${app}/tracks/${encodeURIComponent(track)}/releases`),
			Releases,
		).pipe(
			Effect.catchIf(
				({ status }) => status === NOT_FOUND,
				() => Effect.succeed<typeof Releases.Type>({}),
			),
			Effect.map(({ releases = [] }) =>
				releases.flatMap(({ releaseLifecycleState = "", releaseName = "a release" }) => {
					const advice = ADVICE.get(releaseLifecycleState);
					return advice === undefined || !stops(track, releaseLifecycleState) ? [] : [advice(`${releaseName} on the track ${track}`)];
				}),
			),
		),
	);
	return found.flat();
});
