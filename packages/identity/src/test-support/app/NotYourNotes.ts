import { Schema } from "effect";

export class NotYourNotes extends Schema.TaggedError<NotYourNotes>()("NotYourNotes", { owner: Schema.String }) {}
