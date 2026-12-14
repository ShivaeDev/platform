import { Data } from "effect";

export class NativeStartFailed extends Data.TaggedError("NativeStartFailed")<{
	readonly cause?: unknown;
	readonly message: string;
}> {}
