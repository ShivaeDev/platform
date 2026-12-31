import { Data, Effect } from "effect";
import { SecureRandom } from "effect/crypto";
import { PHOTOS_PATH } from "@shivaedev/photos/photosPath.ts";
import type { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { samplePhoto } from "#photos/sample.ts";

export class PhotoNotStored extends Data.TaggedError("PhotoNotStored")<{
	readonly status: number;
}> {
	override get message(): string {
		return `The host refused the photo with ${this.status}`;
	}
}

export const sentPhoto = Effect.fn("PhotosStory.sentPhoto")(function* (
	visitor: Pick<Effect.Success<ReturnType<typeof httpVisitor>>, "request">,
	photo: Uint8Array<ArrayBuffer> = samplePhoto,
) {
	const id = yield* Effect.sync(() => SecureRandom.uuidV4Unsafe());
	const answer = yield* visitor.request(`${PHOTOS_PATH}/${id}`, { body: photo, method: "PUT" });
	if (!answer.ok) {
		return yield* new PhotoNotStored({ status: answer.status });
	}
	return id;
});
