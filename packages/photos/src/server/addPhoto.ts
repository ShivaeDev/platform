import { ByteSize, DateTime, Effect } from "effect";
import { HttpIncomingMessage, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { readBoundedBody } from "@shivaedev/http/server/boundedBody.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";
import { checkedPhoto } from "#server/checkedPhoto.ts";
import { StoredPhotos } from "#server/StoredPhotos.ts";

// A shrunk photo has about one megabyte. The host's own limit is for calls, which stay small.
const LARGEST_PHOTO = ByteSize.mebibytes(4);

export const addPhoto = Effect.fn("Photos.addPhoto")(function* () {
	const { id: ownerId } = yield* SessionUser;
	yield* rateLimit({ key: `photos:${ownerId}`, per: 100, window: "1 hour" });
	const sent = yield* readBoundedBody().pipe(Effect.provideService(HttpIncomingMessage.MaxBodySize, LARGEST_PHOTO));
	const photo = yield* checkedPhoto(new Uint8Array(sent));
	const photos = yield* StoredPhotos;
	const { id } = yield* photos.insert({ ...photo, createdAt: yield* DateTime.nowAsDate, kept: false, ownerId });
	return yield* HttpServerResponse.json({ id }, { status: HttpStatus.fromLiteral("Created") });
});
