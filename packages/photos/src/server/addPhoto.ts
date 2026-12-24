import { ByteSize, DateTime, Effect } from "effect";
import { HttpIncomingMessage, HttpServerRequest, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { Forbidden } from "@shivaedev/errors/taxonomy.ts";
import { readBoundedBody } from "@shivaedev/http/server/boundedBody.ts";
import { clientAddress } from "@shivaedev/http/server/clientAddress.ts";
import { HostClientAddress } from "@shivaedev/http/server/HostClientAddress.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { UserDirectory } from "@shivaedev/identity/server/UserDirectory.ts";
import { rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";
import { checkedPhoto } from "#server/checkedPhoto.ts";
import { StoredPhotos } from "#server/StoredPhotos.ts";

// A shrunk photo has about one megabyte. The host's own limit is for calls, which stay small.
const LARGEST_PHOTO = ByteSize.mebibytes(4);

export const addPhoto = Effect.fn("Photos.addPhoto")(function* () {
	const { id: ownerId } = yield* SessionUser;
	// Anybody can become a guest again and again, so the limit for each person would not hold them.
	if (!(yield* (yield* UserDirectory).accountHolders([ownerId])).has(ownerId)) {
		return yield* new Forbidden({ message: "Create an account to add photos." });
	}
	yield* rateLimit({ key: `photos:${ownerId}`, per: 100, window: "1 hour" });
	const { headers } = yield* HttpServerRequest.HttpServerRequest;
	const { address } = yield* clientAddress(yield* HostClientAddress)(new Headers(headers));
	yield* rateLimit({ key: `photos-address:${address ?? "unknown"}`, per: 300, window: "1 day" });
	const sent = yield* readBoundedBody().pipe(Effect.provideService(HttpIncomingMessage.MaxBodySize, LARGEST_PHOTO));
	const photo = yield* checkedPhoto(new Uint8Array(sent));
	const photos = yield* StoredPhotos;
	const { id } = yield* photos.insert({ ...photo, createdAt: yield* DateTime.nowAsDate, kept: false, ownerId });
	return yield* HttpServerResponse.json({ id }, { status: HttpStatus.fromLiteral("Created") });
});
