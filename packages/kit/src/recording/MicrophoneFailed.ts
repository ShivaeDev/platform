import { Data } from "effect";

export class MicrophoneFailed extends Data.TaggedError("MicrophoneFailed")<{ readonly cause: unknown; readonly message: string }> {}
