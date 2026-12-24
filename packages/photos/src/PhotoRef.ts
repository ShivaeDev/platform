import { Schema } from "effect";
import { PhotoId } from "#PhotoId.ts";

// What a list of the app tells the page about a photo, so that its place on the page has the right shape before the photo is there.
export const PhotoRef = Schema.Struct({ height: Schema.Int, id: PhotoId, width: Schema.Int });
export type PhotoRef = typeof PhotoRef.Type;
