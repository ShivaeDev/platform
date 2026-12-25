import { InvalidTitle } from "#test/notes.ts";

export const fieldRejection = new InvalidTitle({ field: "body", message: "Only the title is checked" });
