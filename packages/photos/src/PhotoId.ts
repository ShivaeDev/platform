import { Schema } from "effect";

export const PhotoId = Schema.String.check(Schema.isUUID());
