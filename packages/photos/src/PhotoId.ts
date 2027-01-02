import { Schema } from "effect";

// A form reads from the type that this is no text to type, also after `annotate`.
export interface PhotoId extends Schema.String {
	readonly "~@shivaedev/form/kind"?: "PhotoId by photoPicker";
	readonly Rebuild: PhotoId;
}

export const PhotoId: PhotoId = Schema.String.check(
	Schema.isNonEmpty({ message: "Choose a photo" }).abort(),
	Schema.isUUID(undefined, { message: "This is not the id of a photo" }),
).annotate({ "~@shivaedev/form/kind": "PhotoId by photoPicker" });
