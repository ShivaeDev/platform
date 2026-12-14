import { Data } from "effect";

export class StoreUpdateFailed extends Data.TaggedError("StoreUpdateFailed")<{
	readonly cause?: unknown;
	readonly message: string;
}> {}
