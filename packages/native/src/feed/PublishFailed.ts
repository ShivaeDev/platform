import { Data } from "effect";

export class PublishFailed extends Data.TaggedError("PublishFailed")<{ readonly message: string }> {}
