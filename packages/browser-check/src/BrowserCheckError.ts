import { Data } from "effect";

export class BrowserCheckError extends Data.TaggedError("BrowserCheckError")<{ readonly message: string }> {}
