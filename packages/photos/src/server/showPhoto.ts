import { Effect, Option, Schema } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";
import { Identity } from "@shivaedev/identity/identity.ts";
import { PhotoId } from "#PhotoId.ts";
import { StoredPhotos } from "#server/StoredPhotos.ts";

const Address = Schema.Struct({ id: PhotoId });

export interface AskedPhoto {
	readonly id: string;
	readonly ownerId: string;
}

export type MaySee<E, R> = (photo: AskedPhoto) => Effect.Effect<boolean, E, R>;

export const gone = new NotFound({ message: "This photo is not there." });

// A refused photo and a missing one get the same answer, so an address tells nobody that there is a photo.
export const showPhoto = Effect.fn("Photos.showPhoto")(function* <E, R>(maySee: MaySee<E, R>) {
	const { id } = yield* HttpRouter.schemaPathParams(Address).pipe(Effect.catchTag("SchemaError", () => gone));
	const photos = yield* StoredPhotos;
	const found = yield* photos.findOne({ where: { id } });
	if (Option.isNone(found)) {
		return yield* gone;
	}
	const { bytes, kept, ownerId } = found.value;
	const own = Option.exists(yield* Effect.serviceOption(Identity), (caller) => caller.id === ownerId);
	// What breaks in the app's rule is for the operator, not for the person who asks.
	if (!(own || (kept && (yield* Effect.orDie(maySee({ id, ownerId })))))) {
		return yield* gone;
	}
	return HttpServerResponse.uint8Array(bytes, {
		contentType: "image/jpeg",
		headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" },
	});
});
