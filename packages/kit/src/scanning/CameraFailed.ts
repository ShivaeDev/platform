import { Data } from "effect";

export class CameraFailed extends Data.TaggedError("CameraFailed")<{ readonly message: string }> {}
