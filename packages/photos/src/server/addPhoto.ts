import { ByteSize, DateTime, Effect } from "effect";
import { HttpIncomingMessage, HttpServerRequest, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { SqlClient } from "effect/sql";
import { Forbidden } from "@shivaedev/errors/taxonomy.ts";
import { readBoundedBody } from "@shivaedev/http/server/boundedBody.ts";
import { clientAddress } from "@shivaedev/http/server/clientAddress.ts";
import { HostClientAddress } from "@shivaedev/http/server/HostClientAddress.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { UserDirectory } from "@shivaedev/identity/server/UserDirectory.ts";
import { rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";
import { checkedPhoto } from "#server/checkedPhoto.ts";
import { photoAddress } from "#server/photoAddress.ts";
import { StoredPhotos } from "#server/StoredPhotos.ts";
import { unreadablePhoto } from "#unreadablePhoto.ts";

const LARGEST_PHOTO = ByteSize.mebibytes(4);

// The page gives the photo its id, so sending it again after a lost answer adds nothing.
export const addPhoto = Effect.fn("Photos.addPhoto")(function* () {
	const { id: ownerId } = yield* SessionUser;
	const { id } = yield* photoAddress.pipe(Effect.catchTag("SchemaError", () => unreadablePhoto));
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
	const sql = yield* SqlClient.SqlClient;
	yield* sql`insert into photos ${sql.insert({ ...photo, createdAt: yield* DateTime.nowAsDate, id, kept: false, ownerId })} on conflict (id) do nothing`;
	if ((yield* (yield* StoredPhotos).count({ where: { id, ownerId } })) === 0) {
		return yield* new Forbidden({ message: "This photo is somebody else's." });
	}
	return HttpServerResponse.empty({ status: HttpStatus.fromLiteral("NoContent") });
});
