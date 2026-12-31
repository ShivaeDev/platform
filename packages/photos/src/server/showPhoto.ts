import { Effect, Option, Schema } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { withSessionUser } from "@shivaedev/identity/server/session.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { PhotoId } from "#PhotoId.ts";
import { PHOTOS_PATH } from "#photosPath.ts";
import { StoredPhotos } from "#server/StoredPhotos.ts";

const Address = Schema.Struct({ id: PhotoId });

export interface AskedPhoto {
	readonly id: string;
	readonly ownerId: string;
}

export type MaySee<E, R> = (photo: AskedPhoto) => Effect.Effect<boolean, E, R>;

// A refused photo and a missing one get the same answer, so an address tells nobody that there is a photo.
export const showPhoto = Effect.fn("Photos.showPhoto")(function* <E, R, EOpen, ROpen>(maySee: MaySee<E, R>, forEverybody: MaySee<EOpen, ROpen>) {
	const gone = new NotFound({ message: "This photo is not there." });
	const { id } = yield* HttpRouter.schemaPathParams(Address).pipe(Effect.catchTag("SchemaError", () => gone));
	const photos = yield* StoredPhotos;
	const found = yield* photos.findOne({ where: { id, ownerId: anyone } });
	if (Option.isNone(found)) {
		return yield* gone;
	}
	const { bytes, kept, ownerId } = found.value;
	// What breaks in the app's rules is for the operator, not for the person who asks.
	const open = kept && (yield* Effect.orDie(forEverybody({ id, ownerId })));
	if (!open) {
		const { headers } = yield* HttpServerRequest.HttpServerRequest;
		const allowed = yield* Effect.gen(function* () {
			const own = ownerId === (yield* SessionUser).id;
			return own || (kept && (yield* Effect.orDie(maySee({ id, ownerId }))));
		}).pipe(
			withSessionUser(headers, `GET ${PHOTOS_PATH}`),
			Effect.catchTag("Unauthorized", () => Effect.succeed(false)),
		);
		if (!allowed) {
			return yield* gone;
		}
	}
	return HttpServerResponse.uint8Array(bytes, {
		contentType: "image/jpeg",
		headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" },
	});
});
