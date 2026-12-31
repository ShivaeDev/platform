import { Schema } from "effect";
import { HttpRouter } from "effect/http";
import { PhotoId } from "#PhotoId.ts";

export const photoAddress = HttpRouter.schemaPathParams(Schema.Struct({ id: PhotoId }));
