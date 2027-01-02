import { Schema } from "effect";

export class Unreadable extends Schema.TaggedError<Unreadable>()("Unreadable", { message: Schema.String }) {}

// A few letters in a file can name a place far to the right, or one long text a million times, so what it opens to has an end.
export const MOST_PLACES = 1_000_000;
export const tooLarge = new Unreadable({ message: "This file is too large to bring in. Copy the lines and columns that you need into a new file." });
