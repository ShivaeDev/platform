import { Effect, Exit, FileSystem, type Redacted, Ref, Schema } from "effect";
import { HttpClientRequest } from "effect/http";
import type { ApiClientError } from "@shivaedev/http/apiClient.ts";
import type { Arrival } from "#server/release/Arrival.ts";
import { askPlay, playToken } from "#server/release/android/askPlay.ts";
import { INTERNAL_TRACK } from "#server/release/android/internalTrack.ts";
import type { PlayAccount } from "#server/release/android/playAccount.ts";
import { deleteEdit, openEdit, type PlayEdit } from "#server/release/android/playEdit.ts";
import { playProblem } from "#server/release/android/playProblem.ts";
import { waitingInPlay } from "#server/release/android/waitingInPlay.ts";
import { refusedBy } from "#server/release/askStore.ts";
import { ReleaseFailed } from "#server/release/Failed.ts";
import { type ReleaseRequest, released } from "#server/release/Request.ts";

const UPLOAD_LIMIT = "15 minutes";
// By default Google Play takes back whatever the app has in review and submits it again together with this release.
const KEEP_REVIEWS = { changesInReviewBehavior: "ERROR_IF_IN_REVIEW" };

const Uploaded = Schema.Struct({ versionCode: Schema.Int });

const setRelease = Effect.fn("Native.setRelease")(function* (
	{ url }: PlayEdit,
	{ build, version }: ReleaseRequest,
	token: Redacted.Redacted,
	status: "completed" | "draft",
) {
	const track = { releases: [{ name: `${version} (${build})`, status, versionCodes: [String(build)] }], track: INTERNAL_TRACK };
	const request = yield* Effect.orDie(HttpClientRequest.bodyJson(HttpClientRequest.put(`${url}/tracks/${INTERNAL_TRACK}`), track));
	yield* askPlay(token, request, Schema.Unknown);
	yield* askPlay(token, HttpClientRequest.post(`${url}:validate`), Schema.Unknown);
	return status;
});

function needsDraft({ bodyExcerpt = "", status }: ApiClientError): boolean {
	return status === 400 && /draft app/iu.test(bodyExcerpt);
}

const fillEdit = Effect.fn("Native.fillEdit")(function* (edit: PlayEdit, request: ReleaseRequest, token: Redacted.Redacted, bundle: Uint8Array) {
	const upload = HttpClientRequest.post(`${edit.uploadUrl}/bundles`, { urlParams: { uploadType: "media" } }).pipe(
		HttpClientRequest.bodyUint8Array(bundle, "application/octet-stream"),
	);
	yield* askPlay(token, upload, Uploaded, UPLOAD_LIMIT);
	return yield* setRelease(edit, request, token, "completed").pipe(Effect.catchIf(needsDraft, () => setRelease(edit, request, token, "draft")));
});

const commit = Effect.fn("Native.commit")(function* ({ url }: PlayEdit, token: Redacted.Redacted, arrival: Ref.Ref<Arrival>) {
	yield* Ref.set(arrival, "unknown");
	yield* askPlay(token, HttpClientRequest.post(`${url}:commit`, { urlParams: KEEP_REVIEWS }), Schema.Unknown, "2 minutes").pipe(
		Effect.tapError((error) => (refusedBy(error) ? Ref.set(arrival, "nothing") : Effect.void)),
	);
});

export const publishToPlay = Effect.fn("Native.publishToPlay")(
	function* (request: ReleaseRequest, account: PlayAccount, file: string, arrival: Ref.Ref<Arrival>) {
		const fs = yield* FileSystem.FileSystem;
		const bundle = yield* fs.readFile(file);
		const token = yield* playToken(account);
		const status = yield* Effect.acquireUseRelease(
			openEdit(request.app.id, token),
			Effect.fnUntraced(function* (edit: PlayEdit) {
				const state = yield* fillEdit(edit, request, token, bundle);
				const waiting = yield* waitingInPlay(request.app.id, edit, token);
				if (waiting.length > 0) {
					return yield* new ReleaseFailed({ message: waiting.join("\n") });
				}
				yield* commit(edit, token, arrival);
				return state;
			}),
			(edit, exit) => (Exit.isSuccess(exit) ? Effect.void : deleteEdit(edit, token)),
		);
		return status === "draft"
			? `Google Play has ${released(request)} as a draft, because the app itself is still a draft there. Roll it out in Play Console > Test and release > Testing > Internal testing`
			: `Google Play released ${released(request)} to the testers of its internal testing`;
	},
	Effect.catchTags({
		ApiClientError: (error) => new ReleaseFailed({ message: playProblem(error) }),
		UnreadableKey: () => new ReleaseFailed({ message: "The service account's private key cannot be read" }),
	}),
);
