import { Data } from "effect";

export class ReleaseFailed extends Data.TaggedError("ReleaseFailed")<{ readonly message: string; readonly notInstalled?: string }> {}
