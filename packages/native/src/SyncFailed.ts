import { Data } from "effect";

export class SyncFailed extends Data.TaggedError("SyncFailed")<{
	readonly message: string;
}> {}
