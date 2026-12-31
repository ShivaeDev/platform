import { Schema } from "effect";

// The person thought better of it, such as somebody who closes the camera without a photo. Nobody tells it.
export class Dismissed extends Schema.TaggedError<Dismissed>()("Dismissed", { message: Schema.String }) {}
