import { Data } from "effect";

// What the phone, its store or the host did not do for the installed app. The message says which.
export class NativeFailed extends Data.TaggedError("NativeFailed")<{
	readonly cause?: unknown;
	readonly message: string;
}> {}
