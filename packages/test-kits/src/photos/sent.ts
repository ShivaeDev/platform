import { Data, Effect, Schema } from "effect";
import { PhotoId } from "@shivaedev/photos/PhotoId.ts";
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

const decodeStored = Schema.decodeUnknownEffect(Schema.Struct({ id: PhotoId }));

export const sentPhoto = Effect.fn("PhotosStory.sentPhoto")(function* (
	visitor: Pick<Effect.Success<ReturnType<typeof httpVisitor>>, "request">,
	photo: Uint8Array<ArrayBuffer> = samplePhoto,
) {
	const answer = yield* visitor.request(PHOTOS_PATH, { body: photo, method: "POST" });
	if (!answer.ok) {
		return yield* new PhotoNotStored({ status: answer.status });
	}
	return (yield* decodeStored(yield* Effect.promise(() => answer.json())).pipe(Effect.orDie)).id;
});
