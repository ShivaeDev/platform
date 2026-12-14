import { Effect, type Redacted, Schema } from "effect";
import { HttpClientRequest } from "effect/http";
import { askPlay } from "#server/release/android/askPlay.ts";

export const HOST = "https://androidpublisher.googleapis.com";
const Edit = Schema.Struct({ id: Schema.String });

// A draft of what Google Play holds of the app. It changes nothing for anybody until it is committed.
export interface PlayEdit {
	readonly uploadUrl: string;
	readonly url: string;
}

export const openEdit = Effect.fn("Native.openEdit")(function* (app: string, token: Redacted.Redacted) {
	const edits = `androidpublisher/v3/applications/${app}/edits`;
	const { id } = yield* askPlay(token, HttpClientRequest.post(`${HOST}/${edits}`), Edit);
	return { uploadUrl: `${HOST}/upload/${edits}/${id}`, url: `${HOST}/${edits}/${id}` } satisfies PlayEdit;
});

// Drops the draft with everything uploaded to it. Google Play forgets it by itself after a while, so a failure here changes nothing.
export const deleteEdit = Effect.fn("Native.deleteEdit")(function* ({ url }: PlayEdit, token: Redacted.Redacted) {
	yield* Effect.ignore(askPlay(token, HttpClientRequest.delete(url), Schema.Unknown, "10 seconds"));
});
