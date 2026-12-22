import { Data } from "effect";

export class PushFailed extends Data.TaggedError("PushFailed")<{
	readonly cause?: unknown;
	readonly message: string;
}> {}
