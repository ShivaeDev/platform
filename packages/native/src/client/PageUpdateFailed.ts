import { Data } from "effect";

export class PageUpdateFailed extends Data.TaggedError("PageUpdateFailed")<{
	readonly cause?: unknown;
	readonly message: string;
}> {}
